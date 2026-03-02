# Техническое задание: Интеграция Bitrix24 Open Lines с системой заявок на возврат

## 1. Бизнес-требования

### 1.1. Цель

Обеспечить двустороннюю коммуникацию между клиентами системы ETS (через чат на сайте) и менеджерами Bitrix24 (через Открытые линии Контакт-центра) в контексте заявок на возврат товаров. Каждая заявка на возврат получает собственную сделку в воронке 30 и отдельный чат в открытых линиях.

### 1.2. Функциональные требования

| # | Требование | Описание |
|---|-----------|----------|
| FR-1 | Создание сделки | При создании `RefundRequestEntity` автоматически создаётся сделка в Битрикс24 в воронке (категории) 30 |
| FR-2 | Хранение связи | В `RefundRequestEntity` сохраняется JSONB-поле `bitrix` с `dealId` и `chatId` |
| FR-3 | Создание чата | При создании заявки автоматически открывается чат в Открытых линиях Битрикс через коннектор |
| FR-4 | Исходящие сообщения | Все сообщения, созданные клиентом в `RefundRequestChatMessageEntity`, отправляются в Битрикс через очередь `BITRIX_CHAT` |
| FR-5 | Входящие сообщения | Ответы менеджера из Битрикс приходят по webhook и сохраняются в `RefundRequestChatMessageEntity` с `userType: 'manager'` |
| FR-6 | Синхронизация статусов | Изменение стадии сделки в воронке 30 через исходящий вебхук Битрикс меняет `status` заявки в нашей системе |
| FR-7 | Вложения → Битрикс | Файлы, прикреплённые клиентом (`fileIds`), отправляются в чат Открытых линий |
| FR-8 | Вложения ← Битрикс | Файлы, отправленные менеджером из Битрикс, скачиваются и сохраняются как `FileEntity` |
| FR-9 | Множественные заявки | Один клиент может создать несколько заявок; каждая получает **отдельную** сделку и **отдельный** чат |
| FR-10 | Очередь | Все сообщения (входящие и исходящие) обрабатываются через BullMQ-очередь `BITRIX_CHAT` в workers-приложении |

### 1.3. Нефункциональные требования

| # | Требование |
|---|-----------|
| NFR-1 | Retry при ошибках API Bitrix24 (exponential backoff, до 5 попыток) |
| NFR-2 | Дедупликация входящих сообщений по `bitrixMessageId` |
| NFR-3 | Обязательное подтверждение доставки (`imconnector.send.status.delivery`) |
| NFR-4 | Rate-limiting: не более 2 запросов/сек к API открытых линий |
| NFR-5 | Логирование всех операций интеграции |

---

## 2. Текущая архитектура (AS-IS)

### 2.1. Ключевые сущности

```
RefundRequestEntity
├── id (int8, PK)
├── contractor → CompanyEntity
├── customer → AccountEntity
├── contactFullName (varchar 255)
├── documentDate (date)
├── documentNumber (varchar 50)
├── brand? → BrandEntity
├── reason → RefundRequestReasonEntity
├── status → RefundRequestStatusEntity
├── dateCreate (timestamptz)
├── uuid (uuid, auto-generated)
└── ... (прочие поля)

RefundRequestChatMessageEntity
├── id (int8, PK)
├── refundRequest → RefundRequestEntity
├── text (text)
├── userType ('customer' | 'manager')
├── userId (int4)
├── isRead (boolean)
├── dateCreate (timestamptz)
├── fileIds (integer[], nullable)
└── attachments (legacy, deprecated)
```

### 2.2. Сервисы

- `RefundRequestService` — CRUD заявок, `lib/service`
- `RefundRequestChatMessageService` — отправка/получение сообщений чата, `lib/service`
- `BitrixService` — REST API Битрикс24 (OAuth, CRM, телефония), `lib/service`

### 2.3. Очереди и Workers

- Очередь `BITRIX` уже существует (`BULL_QUEUES.BITRIX`)
- `BitrixProcessor` в `apps/workers` роутит джобы к handler-сервисам
- Паттерн: `Processor extends WorkerHost` → `switch(job.name)` → handler service
- Динамическая загрузка worker-модулей через `WORKER_QUEUES` env

### 2.4. Webhook

- `POST /api/integrations/bitrix24/webhook` — существующий endpoint
- Через `Bitrix24Controller` события кладутся в очередь `BITRIX`

---

## 3. Целевая архитектура (TO-BE)

### 3.1. Диаграмма потоков

```
┌─────────────────────────────────────────────────────────────────────┐
│                        НАША СИСТЕМА                                 │
│                                                                     │
│  ┌─────────────┐    ┌──────────────┐    ┌────────────────────────┐  │
│  │  Front App  │───▶│  Back App    │───▶│  BullMQ Queue          │  │
│  │  (Angular)  │    │  (NestJS)    │    │  BITRIX_CHAT           │  │
│  │             │◀───│  GraphQL API │◀───│                        │  │
│  └─────────────┘    └──────┬───────┘    └───────────┬────────────┘  │
│                            │                        │               │
│                            │ webhook                │               │
│                            ▼                        ▼               │
│                     ┌──────────────┐    ┌────────────────────────┐  │
│                     │  Bitrix24    │    │  Workers App           │  │
│                     │  Controller  │    │  BitrixChatProcessor   │  │
│                     │  /webhook/*  │    │  BitrixChatHandler     │  │
│                     └──────────────┘    └───────────┬────────────┘  │
│                                                     │               │
└─────────────────────────────────────────────────────┼───────────────┘
                                                      │
                                                      ▼
                                            ┌──────────────────┐
                                            │   Bitrix24 API   │
                                            │  ─ crm.deal.*    │
                                            │  ─ imconnector.* │
                                            │  ─ event.*       │
                                            └──────────────────┘
```

### 3.2. Потоки данных

#### Поток A: Создание заявки → Сделка + Чат

```
1. Клиент создаёт заявку на возврат
2. RefundRequestEntity сохраняется в БД (uuid генерируется)
3. В очередь BITRIX_CHAT добавляется job CREATE_REFUND_DEAL_AND_CHAT
   payload: { refundRequestId }
4. Worker (BitrixChatHandlerService):
   a) crm.deal.add → создаёт сделку в воронке 30
      - TITLE: "Возврат №{id} — {documentNumber}"
      - CATEGORY_ID: 30
      - STAGE_ID: "C30:NEW"
      - Кастомные поля: контрагент, клиент, номер документа
   b) Сохраняет dealId в RefundRequestEntity.bitrix.dealId
   c) imconnector.send.messages → отправляет системное сообщение
      - chat.id = refundRequest.uuid (уникальный чат)
      - chat.name = "Возврат №{id}"
      - user.id = String(customer.id)
      - message.text = "Заявка на возврат №{id} создана. Документ: {documentNumber}"
      - (раньше был disable_crm: 'Y' — отключал автопривязку к CRM; убран, чтобы Bitrix корректно связывал чат с лидом/сделкой)
   d) Сохраняет chatId (uuid) в RefundRequestEntity.bitrix.chatId
```

#### Поток B: Клиент → Битрикс (исходящие сообщения)

```
1. Клиент отправляет сообщение через GraphQL mutation sendRefundRequestChatMessage
2. RefundRequestChatResolver:
   a) Вызывает chatService.sendMessage() → сохраняет в БД
   b) Кладёт в очередь BITRIX_CHAT job SEND_MESSAGE_TO_BITRIX
      payload: { messageId, refundRequestId }
3. Worker (BitrixChatHandlerService):
   a) Загружает RefundRequestEntity (получает uuid, customer)
   b) Загружает RefundRequestChatMessageEntity
   c) Если есть fileIds → для каждого файла:
      - Получает FileEntity → формирует публичный URL
      - Добавляет в массив files: [{ url, name }]
   d) imconnector.send.messages:
      - CONNECTOR: REFUND_CONNECTOR_ID
      - LINE: из конфига (env)
      - MESSAGES: [{
          user: { id: customerId, name, last_name, phone },
          message: { id: messageId, date: timestamp, text, files },
          chat: { id: refundRequest.uuid }
        }]
```

#### Поток C: Битрикс → Клиент (входящие сообщения от менеджера)

```
1. Менеджер отвечает в чате Открытых линий Битрикс24
2. Битрикс вызывает webhook: событие OnImConnectorMessageAdd
   POST /api/integrations/bitrix24/webhook/openline
   payload: {
     event: 'ONIMCONNECTORMESSAGEADD',
     data: {
       CONNECTOR: 'ets_refund_connector',
       MESSAGES: [{
         im: { chat_id: 845, message_id: 344029 },
         message: { text: "Ответ менеджера" },
         chat: { id: "refund-uuid-xxx" }
       }]
     }
   }
3. Bitrix24Controller:
   a) Валидирует CONNECTOR === REFUND_CONNECTOR_ID
   b) Кладёт в очередь BITRIX_CHAT job INCOMING_MESSAGE_FROM_BITRIX
      payload: полный body webhook'а
4. Worker (BitrixChatHandlerService):
   a) Извлекает chat.id → находит RefundRequestEntity по uuid
   b) Проверяет дедупликацию по im.message_id (bitrixMessageId)
   c) Создаёт RefundRequestChatMessageEntity:
      - refundRequest: найденная заявка
      - text: message.text (конвертация BB-кодов в plain text)
      - userType: 'manager'
      - userId: 0 (или ID менеджера Битрикс, если доступен)
      - bitrixMessageId: String(im.message_id)
   d) Если есть файлы в сообщении → job DOWNLOAD_ATTACHMENT_FROM_BITRIX
   e) imconnector.send.status.delivery → подтверждает доставку:
      - CONNECTOR, LINE, MESSAGES[{ im, message: { id: [savedId] }, chat }]
```

#### Поток D: Изменение стадии сделки → Обновление статуса

```
1. Менеджер перемещает сделку по стадиям воронки 30 в Битрикс
2. Исходящий вебхук Битрикс → POST /api/integrations/bitrix24/webhook
   payload: { event: 'ONCRMDEALUPDATE', data: { FIELDS: { ID: dealId } } }
3. Bitrix24Controller:
   a) Определяет, что это событие сделки
   b) Кладёт в очередь BITRIX_CHAT job REFUND_DEAL_STAGE_CHANGED
      payload: body
4. Worker (BitrixChatHandlerService):
   a) Извлекает dealId из payload
   b) crm.deal.get → получает текущую стадию и CATEGORY_ID
   c) Если CATEGORY_ID !== 30 → пропускает (не наша воронка)
   d) Находит RefundRequestEntity по bitrix.dealId
   e) Маппит STAGE_ID → RefundRequestStatusEntity.id
      (по конфигу REFUND_DEAL_STAGE_TO_STATUS)
   f) Обновляет refundRequest.status
   g) Логирует изменение
```

---

## 4. Изменения в схеме данных

### 4.1. RefundRequestEntity — новое поле `bitrix`

```typescript
@Property({ type: 'jsonb', nullable: true, default: null })
bitrix?: {
  dealId?: string;       // ID сделки в воронке 30 Битрикс
  chatId?: string;       // ID чата (= uuid заявки, наш идентификатор)
  contactId?: string;    // ID контакта Битрикс (опционально)
} | null;
```

**Обоснование**: JSONB вместо отдельных колонок — гибкость расширения, аналогия с `ClientEntity.bitrix`.

### 4.2. RefundRequestChatMessageEntity — новое поле `bitrixMessageId`

```typescript
@Property({ columnType: 'text', nullable: true, fieldName: 'bitrix_message_id' })
bitrixMessageId?: string | null;
```

**Назначение**: Хранит `im.message_id` из Битрикс для дедупликации входящих сообщений.

### 4.3. Миграция

```sql
-- UP
ALTER TABLE "public"."refund_request"
  ADD COLUMN IF NOT EXISTS "bitrix" jsonb NULL DEFAULT NULL;

ALTER TABLE "public"."refund_request_chat_messages"
  ADD COLUMN IF NOT EXISTS "bitrix_message_id" text NULL;

CREATE INDEX IF NOT EXISTS "idx_refund_request_bitrix_deal_id"
  ON "public"."refund_request" ((bitrix->>'dealId'))
  WHERE bitrix IS NOT NULL;

-- DOWN
DROP INDEX IF EXISTS "idx_refund_request_bitrix_deal_id";
ALTER TABLE "public"."refund_request" DROP COLUMN IF EXISTS "bitrix";
ALTER TABLE "public"."refund_request_chat_messages" DROP COLUMN IF EXISTS "bitrix_message_id";
```

---

## 5. Конфигурация

### 5.1. Новые переменные окружения

```env
# Коннектор открытых линий для возвратов
BITRIX_REFUND_CONNECTOR_ID=ets_refund_connector
BITRIX_REFUND_OPEN_LINE_ID=<id линии, после активации в UI Битрикс>
```

### 5.2. Перечисления (enums)

#### `bull-queues.enum.ts`

```typescript
BITRIX_CHAT = 'BITRIX_CHAT',
```

#### `bull-jobs.enum.ts` — новый enum

```typescript
export enum BITRIX_CHAT_JOBS {
  CREATE_REFUND_DEAL_AND_CHAT = 'CREATE_REFUND_DEAL_AND_CHAT',
  SEND_MESSAGE_TO_BITRIX = 'SEND_MESSAGE_TO_BITRIX',
  INCOMING_MESSAGE_FROM_BITRIX = 'INCOMING_MESSAGE_FROM_BITRIX',
  REFUND_DEAL_STAGE_CHANGED = 'REFUND_DEAL_STAGE_CHANGED',
  SEND_ATTACHMENT_TO_BITRIX = 'SEND_ATTACHMENT_TO_BITRIX',
  DOWNLOAD_ATTACHMENT_FROM_BITRIX = 'DOWNLOAD_ATTACHMENT_FROM_BITRIX',
}
```

#### `module-names.enum.ts`

```typescript
BITRIX_CHAT = 'bitrix-chat',
```

### 5.3. Конфигурация стадий воронки 30

Файл: `lib/config/src/lib/bitrix/refund-deal-stages.config.ts`

```typescript
import { BitrixDealCategory } from './deal-stages.config';

/** Воронка 30 — Заявки на возврат */
export const REFUND_DEAL_CATEGORY = 30; // Добавить в BitrixDealCategory enum

/**
 * Маппинг стадий воронки 30 → ID статуса RefundRequestStatusEntity
 * Ключ: STAGE_ID из Битрикс, значение: id из таблицы refund_request_status
 * 
 * ВНИМАНИЕ: конкретные значения стадий (C30:NEW и т.д.) нужно
 * скорректировать после создания воронки в Битрикс24
 */
export const REFUND_DEAL_STAGE_TO_STATUS: Record<string, number> = {
  'C30:NEW': 1,             // Новая
  'C30:PREPARATION': 2,     // В обработке
  'C30:PREPAYMENT_INVOICE': 3, // Ожидание документов
  'C30:EXECUTING': 4,       // Возврат оформлен
  'C30:WON': 5,             // Завершена (успех)
  'C30:LOSE': 6,            // Отклонена
};

/**
 * Обратный маппинг: статус заявки → стадия сделки
 */
export const REFUND_STATUS_TO_DEAL_STAGE: Record<number, string> = Object.fromEntries(
  Object.entries(REFUND_DEAL_STAGE_TO_STATUS).map(([stage, statusId]) => [statusId, stage]),
);
```

### 5.4. Конфигурация коннектора

Файл: `lib/config/src/lib/bitrix/refund-connector.config.ts`

```typescript
/**
 * ID коннектора открытых линий для заявок на возврат.
 * Регистрируется один раз через imconnector.register
 */
export const REFUND_CONNECTOR_ID = 'ets_refund_connector';
```

---

## 6. Компоненты реализации

### 6.1. lib/service — Сервисный слой

#### 6.1.1. BitrixService — новые методы

Добавить в существующий `lib/service/src/lib/bitrix/bitrix.service.ts`:

```typescript
/**
 * Отправляет сообщения в открытую линию через коннектор.
 * @see https://apidocs.bitrix24.ru/api-reference/imopenlines/imconnector/imconnector-send-messages.html
 */
async sendConnectorMessages(params: {
  connectorId: string;
  lineId: string;
  messages: Array<{
    user: { id: string; name: string; last_name?: string; phone?: string; email?: string };
    message: {
      id: string;
      date: number;       // unix timestamp (seconds)
      text?: string;
      files?: Array<{ url: string; name: string }>;
      disable_crm?: 'Y';
    };
    chat: { id: string; name?: string; url?: string };
  }>;
}): Promise<any>;

/**
 * Подтверждает доставку сообщений из открытой линии.
 * ОБЯЗАТЕЛЬНО вызывать в ответ на OnImConnectorMessageAdd.
 * @see https://apidocs.bitrix24.ru/api-reference/imopenlines/imconnector/imconnector-send-status-delivery.html
 */
async sendConnectorDeliveryStatus(params: {
  connectorId: string;
  lineId: string;
  messages: Array<{
    im: { chat_id: number; message_id: number };
    message: { id: number[] };
    chat: { id: string };
  }>;
}): Promise<any>;

/**
 * Регистрирует коннектор в Битрикс24 (одноразовая операция установки).
 * @see https://apidocs.bitrix24.ru/api-reference/imopenlines/imconnector/imconnector-register.html
 */
async registerConnector(params: {
  id: string;
  name: string;
  icon: { DATA_IMAGE: string; COLOR: string; SIZE: string; POSITION: string };
  placementHandler: string;
}): Promise<any>;

/**
 * Подписывается на событие Битрикс24 (одноразовая операция установки).
 */
async bindEvent(event: string, handlerUrl: string): Promise<any>;
```

#### 6.1.2. RefundRequestBitrixService — новый сервис

Файл: `lib/service/src/lib/refund-request/refund-request-bitrix.service.ts`

```typescript
@Injectable()
export class RefundRequestBitrixService {
  constructor(
    private readonly em: EntityManager,
    private readonly bitrixService: BitrixService,
    private readonly chatMessageService: RefundRequestChatMessageService,
  ) {}

  /**
   * Создаёт сделку в воронке 30 и отправляет первое сообщение в Open Lines.
   * Вызывается из worker job CREATE_REFUND_DEAL_AND_CHAT.
   */
  async createDealAndChat(refundRequestId: number): Promise<{
    dealId: string;
    chatId: string;
  }>;

  /**
   * Отправляет сообщение из нашей системы в Bitrix Open Lines.
   * Вызывается из worker job SEND_MESSAGE_TO_BITRIX.
   */
  async sendMessageToBitrix(messageId: number): Promise<void>;

  /**
   * Обрабатывает входящее сообщение из Bitrix (ответ менеджера).
   * Создаёт RefundRequestChatMessageEntity, подтверждает доставку.
   * Вызывается из worker job INCOMING_MESSAGE_FROM_BITRIX.
   */
  async processIncomingMessage(payload: {
    connector: string;
    messages: Array<{
      im: { chat_id: number; message_id: number };
      message: { text: string };
      chat: { id: string };
    }>;
  }): Promise<void>;

  /**
   * Обрабатывает изменение стадии сделки из воронки 30.
   * Обновляет статус RefundRequestEntity.
   * Вызывается из worker job REFUND_DEAL_STAGE_CHANGED.
   */
  async processDealStageChange(webhookPayload: Record<string, unknown>): Promise<void>;

  /**
   * Формирует публичный URL файла из FileEntity для отправки в Bitrix.
   */
  private getPublicFileUrl(fileId: number): Promise<string>;

  /**
   * Скачивает файл из Bitrix и сохраняет как FileEntity.
   */
  async downloadAndSaveAttachment(
    fileUrl: string,
    fileName: string,
    refundRequestId: number,
    messageId: number,
  ): Promise<number>;
}
```

### 6.2. apps/workers — Worker-модуль

#### 6.2.1. Структура файлов

```
apps/workers/src/app/modules/bitrix-chat/
├── bitrix-chat.module.ts
├── bitrix-chat.processor.ts
└── services/
    └── bitrix-chat-handler.service.ts
```

#### 6.2.2. BitrixChatProcessor

```typescript
@Processor(BULL_QUEUES.BITRIX_CHAT, {
  limiter: { max: 2, duration: 1000 },  // 2 req/sec для Open Lines API
})
export class BitrixChatProcessor extends WorkerHost {
  private readonly logger = new Logger(BitrixChatProcessor.name);

  constructor(private readonly handler: BitrixChatHandlerService) {
    super();
  }

  async process(job: Job): Promise<any> {
    this.logger.debug(`Processing BitrixChat job: ${job.name}`);

    switch (job.name) {
      case BITRIX_CHAT_JOBS.CREATE_REFUND_DEAL_AND_CHAT:
        return this.handler.createDealAndChat(job);

      case BITRIX_CHAT_JOBS.SEND_MESSAGE_TO_BITRIX:
        return this.handler.sendMessage(job);

      case BITRIX_CHAT_JOBS.INCOMING_MESSAGE_FROM_BITRIX:
        return this.handler.processIncoming(job);

      case BITRIX_CHAT_JOBS.REFUND_DEAL_STAGE_CHANGED:
        return this.handler.processStageChange(job);

      case BITRIX_CHAT_JOBS.SEND_ATTACHMENT_TO_BITRIX:
        return this.handler.sendAttachment(job);

      case BITRIX_CHAT_JOBS.DOWNLOAD_ATTACHMENT_FROM_BITRIX:
        return this.handler.downloadAttachment(job);

      default:
        this.logger.warn(`Unknown job name: ${job.name}`);
        return null;
    }
  }
}
```

#### 6.2.3. BitrixChatModule

```typescript
@Module({
  imports: [
    ServiceModule,
    BullModule.registerQueue({
      name: BULL_QUEUES.BITRIX_CHAT,
      defaultJobOptions: {
        attempts: 5,
        backoff: { type: 'exponential', delay: 5000 },
        removeOnComplete: { count: 500 },
        removeOnFail: { count: 200 },
      },
    }),
  ],
  providers: [BitrixChatProcessor, BitrixChatHandlerService],
  exports: [BitrixChatProcessor],
})
export class BitrixChatModule {}
```

#### 6.2.4. BitrixChatHandlerService

```typescript
@Injectable()
export class BitrixChatHandlerService {
  constructor(
    private readonly em: EntityManager,
    private readonly refundBitrixService: RefundRequestBitrixService,
  ) {}

  @CreateRequestContext()
  async createDealAndChat(job: Job): Promise<void> {
    const { refundRequestId } = job.data;
    await job.log(`[НАЧАЛО] Создание сделки и чата для заявки ${refundRequestId}`);
    const result = await this.refundBitrixService.createDealAndChat(refundRequestId);
    await job.log(`[ГОТОВО] dealId=${result.dealId}, chatId=${result.chatId}`);
  }

  @CreateRequestContext()
  async sendMessage(job: Job): Promise<void> {
    const { messageId } = job.data;
    await job.log(`[НАЧАЛО] Отправка сообщения ${messageId} в Bitrix`);
    await this.refundBitrixService.sendMessageToBitrix(messageId);
    await job.log(`[ГОТОВО] Сообщение отправлено`);
  }

  @CreateRequestContext()
  async processIncoming(job: Job): Promise<void> {
    await job.log(`[НАЧАЛО] Обработка входящего сообщения из Bitrix`);
    await this.refundBitrixService.processIncomingMessage(job.data);
    await job.log(`[ГОТОВО] Сообщение сохранено`);
  }

  @CreateRequestContext()
  async processStageChange(job: Job): Promise<void> {
    await job.log(`[НАЧАЛО] Обработка изменения стадии сделки`);
    await this.refundBitrixService.processDealStageChange(job.data);
    await job.log(`[ГОТОВО] Статус обновлён`);
  }

  // sendAttachment, downloadAttachment — аналогично
}
```

### 6.3. apps/back — API-слой

#### 6.3.1. Bitrix24Controller — новые endpoints

Добавить в `apps/back/src/app/api/integrations/bitrix24.controller.ts`:

```typescript
/**
 * Webhook для событий Open Lines коннектора.
 * Принимает OnImConnectorMessageAdd (ответ менеджера).
 */
@Post('webhook/openline')
async handleOpenLineWebhook(@Body() body: any): Promise<{ success: boolean }> {
  const event = body.event?.toUpperCase();

  if (
    event === 'ONIMCONNECTORMESSAGEADD' &&
    body.data?.CONNECTOR === this.refundConnectorId
  ) {
    await this.bitrixChatQueue.add(
      BITRIX_CHAT_JOBS.INCOMING_MESSAGE_FROM_BITRIX,
      {
        connector: body.data.CONNECTOR,
        messages: body.data.MESSAGES,
      },
      { removeOnComplete: { count: 500 }, removeOnFail: { count: 100 } },
    );
  }

  return { success: true };
}
```

Расширить существующий `handleWebhook`:

```typescript
@Post('webhook')
async handleWebhook(@Body() body: any): Promise<{ success: boolean }> {
  // ... существующая логика (WEBHOOK_EVENT) ...

  // Новое: если это обновление сделки — проверяем, не из воронки ли 30
  if (body.event === 'ONCRMDEALUPDATE') {
    await this.bitrixChatQueue.add(
      BITRIX_CHAT_JOBS.REFUND_DEAL_STAGE_CHANGED,
      body,
      { removeOnComplete: { count: 500 }, removeOnFail: { count: 100 } },
    );
  }

  return { success: true };
}
```

#### 6.3.2. RefundRequestChatResolver — интеграция с очередью

Добавить `@InjectQueue(BULL_QUEUES.BITRIX_CHAT)` и отправку в очередь после сохранения сообщения:

```typescript
@Mutation(() => RefundRequestChatMessageOutput)
async sendRefundRequestChatMessage(
  @Args('input') input: SendRefundRequestChatMessageInput,
  @AccountCtx() account: AccountEntity,
): Promise<RefundRequestChatMessageOutput> {
  await this.assertAccess(input.refundRequestId, account.id);

  const message = await this.chatService.sendMessage({
    refundRequestId: input.refundRequestId,
    text: input.text.trim(),
    userType: 'customer',
    userId: account.id,
    fileIds: input.fileIds ?? null,
  });

  // Отправить в очередь на пересылку в Bitrix Open Lines
  await this.bitrixChatQueue.add(
    BITRIX_CHAT_JOBS.SEND_MESSAGE_TO_BITRIX,
    { messageId: message.id, refundRequestId: input.refundRequestId },
    { removeOnComplete: { count: 500 }, removeOnFail: { count: 100 } },
  );

  return { /* маппинг */ };
}
```

### 6.4. Bitrix24Module — обновление

```typescript
@Module({
  imports: [
    ServiceModule,
    BullModule.registerQueue({ name: BULL_QUEUES.BITRIX }),
    BullModule.registerQueue({ name: BULL_QUEUES.BITRIX_CHAT }),  // NEW
  ],
  controllers: [Bitrix24Controller],
})
export class Bitrix24Module {}
```

---

## 7. Bitrix24 API: используемые методы

### 7.1. CRM (сделки)

| Метод | Назначение | Когда вызывается |
|-------|-----------|-----------------|
| `crm.deal.add` | Создание сделки в воронке 30 | Job CREATE_REFUND_DEAL_AND_CHAT |
| `crm.deal.get` | Получение данных сделки (стадия) | Job REFUND_DEAL_STAGE_CHANGED |
| `crm.deal.update` | Обновление сделки | При необходимости |

### 7.2. Open Lines (коннектор)

| Метод | Назначение | Когда вызывается |
|-------|-----------|-----------------|
| `imconnector.register` | Регистрация коннектора | Одноразово при установке |
| `imconnector.activate` | Активация коннектора на линии | Одноразово через UI Битрикс |
| `imconnector.send.messages` | Отправка сообщения клиента | Job SEND_MESSAGE_TO_BITRIX |
| `imconnector.send.status.delivery` | Подтверждение доставки | Job INCOMING_MESSAGE_FROM_BITRIX |
| `imconnector.connector.data.set` | Настройки коннектора (имя, url) | Одноразово при установке |

### 7.3. События (webhooks)

| Событие | Назначение | Наш handler |
|---------|-----------|-------------|
| `OnImConnectorMessageAdd` | Ответ менеджера в чат | POST /webhook/openline |
| `ONCRMDEALUPDATE` | Изменение стадии сделки | POST /webhook |

### 7.4. Ограничения API

- `imconnector.*` **не работает через вебхуки Битрикс**, только OAuth
- Rate limit: 2 запроса/сек для REST API (учтено в limiter процессора)
- Batch: до 50 команд за раз
- Файлы в `imconnector.send.messages`: передаются как URL (должен быть публичным)

---

## 8. Обработка вложений

### 8.1. Исходящие: наша система → Bitrix

```
1. Клиент прикрепляет файлы при отправке сообщения (fileIds в input)
2. Файлы уже загружены через POST /files/upload (folder=refund-attachments)
3. FileEntity содержит путь к файлу на сервере
4. Worker формирует публичный URL: {appUrl}/uploads/{filepath}
5. URL передаётся в imconnector.send.messages → message.files
6. Битрикс загружает файл по URL и показывает в чате
```

**Требование к файлам**: URL должен быть доступен из интернета (с портала Битрикс). Если файлы за авторизацией — нужен механизм signed URL или временных токенов.

### 8.2. Входящие: Bitrix → наша система

```
1. Менеджер отправляет файл в чат Открытых линий
2. Webhook OnImConnectorMessageAdd содержит данные файла
3. Worker создаёт job DOWNLOAD_ATTACHMENT_FROM_BITRIX:
   - Скачивает файл (через URL из payload или disk.file.get)
   - Сохраняет в папку refund-attachments
   - Создаёт FileEntity
   - Обновляет RefundRequestChatMessageEntity.fileIds (добавляет fileId)
```

---

## 9. Обработка ошибок

### 9.1. Стратегия retry

| Job | attempts | backoff | Обоснование |
|-----|----------|---------|-------------|
| CREATE_REFUND_DEAL_AND_CHAT | 5 | exponential, 5s | Критично, сделка должна быть создана |
| SEND_MESSAGE_TO_BITRIX | 5 | exponential, 5s | Сообщение уже в БД, нужна доставка |
| INCOMING_MESSAGE_FROM_BITRIX | 3 | exponential, 3s | Повторный webhook от Битрикс маловероятен |
| REFUND_DEAL_STAGE_CHANGED | 3 | exponential, 3s | Идемпотентная операция |
| DOWNLOAD_ATTACHMENT_FROM_BITRIX | 5 | exponential, 10s | Файл может быть временно недоступен |

### 9.2. Обработка QUERY_LIMIT_EXCEEDED

Если Bitrix API возвращает `QUERY_LIMIT_EXCEEDED` — job бросает ошибку, BullMQ делает retry с backoff. Limiter процессора (2 req/sec) минимизирует вероятность.

### 9.3. Обработка expired_token

Уже реализовано в `BitrixService.handleBitrixError()` — автоматическое обновление токена и повторный запрос.

### 9.4. Дедупликация

- **Входящие сообщения**: проверка `bitrixMessageId` перед сохранением. Если `im.message_id` уже существует в БД — пропуск.
- **Исходящие сообщения**: BullMQ гарантирует at-least-once. Повторная отправка `imconnector.send.messages` с тем же `message.id` безопасна — Битрикс дедуплицирует по ID.

---

## 10. Регистрация модулей

### 10.1. lib/service/src/lib/service.module.ts

Добавить:
- `RefundRequestBitrixService` в `providers` и `exports`

### 10.2. lib/service/src/lib/index.ts

Добавить экспорт:
- `RefundRequestBitrixService`

### 10.3. lib/service/src/lib/refund-request/index.ts

Добавить экспорт:
- `RefundRequestBitrixService` из `./refund-request-bitrix.service`

### 10.4. lib/config/src/lib/enums/bull-queues.enum.ts

Добавить: `BITRIX_CHAT = 'BITRIX_CHAT'`

### 10.5. lib/config/src/lib/enums/bull-jobs.enum.ts

Добавить: `export enum BITRIX_CHAT_JOBS { ... }`

### 10.6. lib/config/src/lib/bitrix/deal-stages.config.ts

Добавить: `REFUND_REQUESTS = 30` в `BitrixDealCategory`

### 10.7. apps/back/src/app/app.module.ts

Добавить в `BullModule.registerQueue`: `{ name: BULL_QUEUES.BITRIX_CHAT }`

### 10.8. apps/workers/src/app/enums/module-names.enum.ts

Добавить: `BITRIX_CHAT = 'bitrix-chat'`

### 10.9. apps/workers/src/app/app.module.ts

Зарегистрировать `BitrixChatModule` в динамической загрузке по `MODULE_NAMES.BITRIX_CHAT`

### 10.10. Bitrix24Config (lib/config)

Добавить поля:
```typescript
@IsOptional()
@IsString()
refundConnectorId: string = this.configService.get<string>('BITRIX_REFUND_CONNECTOR_ID') ?? 'ets_refund_connector';

@IsOptional()
@IsString()
refundOpenLineId: string = this.configService.get<string>('BITRIX_REFUND_OPEN_LINE_ID') ?? '';
```

---

## 11. Первоначальная настройка (одноразовые операции)

### 11.1. Регистрация коннектора

Выполняется один раз (скрипт или CLI-команда):

```typescript
// 1. Зарегистрировать коннектор
await bitrixService.restCall('imconnector.register', {
  ID: 'ets_refund_connector',
  NAME: 'ETS — Возврат товаров',
  ICON: {
    DATA_IMAGE: 'data:image/svg+xml;charset=US-ASCII,...', // SVG иконка
    COLOR: '#4CAF50',
    SIZE: '100%',
    POSITION: 'center',
  },
  PLACEMENT_HANDLER: `${appUrl}/api/integrations/bitrix24/connector/handler`,
});

// 2. Подписаться на событие ответов менеджера
await bitrixService.restCall('event.bind', {
  event: 'OnImConnectorMessageAdd',
  handler: `${appUrl}/api/integrations/bitrix24/webhook/openline`,
});

// 3. Подписаться на событие обновления сделок
await bitrixService.restCall('event.bind', {
  event: 'ONCRMDEALUPDATE',
  handler: `${appUrl}/api/integrations/bitrix24/webhook`,
});
```

### 11.2. Активация коннектора в UI

1. Перейти в Битрикс24 → Контакт-центр
2. Найти коннектор «ETS — Возврат товаров»
3. Подключить к нужной открытой линии
4. Записать LINE ID в переменную окружения `BITRIX_REFUND_OPEN_LINE_ID`

### 11.3. Создание воронки 30

1. В Битрикс24 → CRM → Сделки → создать воронку «Возвраты» (ID = 30)
2. Настроить стадии и записать их ID
3. Обновить маппинг в `refund-deal-stages.config.ts`

---

## 12. План реализации

### Этап 1: Инфраструктура

| # | Задача | Файлы | Зависимости |
|---|--------|-------|-------------|
| 1.1 | Миграция: поле `bitrix` в `refund_request`, поле `bitrix_message_id` в `refund_request_chat_messages` | `lib/migrations/` | — |
| 1.2 | Обновить `RefundRequestEntity` | `lib/service/.../refund-request.entity.ts` | 1.1 |
| 1.3 | Обновить `RefundRequestChatMessageEntity` | `lib/service/.../refund-request-chat-message.entity.ts` | 1.1 |
| 1.4 | Добавить `BITRIX_CHAT` в `bull-queues.enum.ts` | `lib/config/` | — |
| 1.5 | Добавить `BITRIX_CHAT_JOBS` в `bull-jobs.enum.ts` | `lib/config/` | — |
| 1.6 | Добавить `BITRIX_CHAT` в `module-names.enum.ts` | `apps/workers/` | — |
| 1.7 | Добавить конфиг стадий воронки 30 | `lib/config/.../bitrix/` | — |
| 1.8 | Добавить поля в `Bitrix24Config` | `lib/config/.../env/` | — |

### Этап 2: Сервисный слой

| # | Задача | Файлы | Зависимости |
|---|--------|-------|-------------|
| 2.1 | Добавить методы Open Lines в `BitrixService` | `lib/service/.../bitrix/bitrix.service.ts` | — |
| 2.2 | Создать `RefundRequestBitrixService` | `lib/service/.../refund-request/` | 2.1 |
| 2.3 | Зарегистрировать в `ServiceModule` | `lib/service/.../service.module.ts` | 2.2 |
| 2.4 | Экспортировать из `index.ts` | `lib/service/src/lib/index.ts` | 2.2 |

### Этап 3: Worker

| # | Задача | Файлы | Зависимости |
|---|--------|-------|-------------|
| 3.1 | Создать `BitrixChatModule` | `apps/workers/.../bitrix-chat/` | 2.x |
| 3.2 | Создать `BitrixChatProcessor` | `apps/workers/.../bitrix-chat/` | 3.1 |
| 3.3 | Создать `BitrixChatHandlerService` | `apps/workers/.../bitrix-chat/services/` | 2.2 |
| 3.4 | Зарегистрировать в workers `app.module.ts` | `apps/workers/src/app/app.module.ts` | 3.1 |

### Этап 4: API (Back App)

| # | Задача | Файлы | Зависимости |
|---|--------|-------|-------------|
| 4.1 | Добавить `BITRIX_CHAT` очередь в `app.module.ts` | `apps/back/.../app.module.ts` | 1.4 |
| 4.2 | Обновить `Bitrix24Module` | `apps/back/.../bitrix24.module.ts` | 1.4 |
| 4.3 | Добавить endpoint `POST webhook/openline` в `Bitrix24Controller` | `apps/back/.../bitrix24.controller.ts` | 4.2 |
| 4.4 | Расширить `handleWebhook` для ONCRMDEALUPDATE | `apps/back/.../bitrix24.controller.ts` | 4.2 |
| 4.5 | Обновить `RefundRequestChatResolver` — отправка в очередь | `apps/back/.../refund-request-chat.resolver.ts` | 4.1 |
| 4.6 | Добавить вызов CREATE_REFUND_DEAL_AND_CHAT при создании заявки | Место создания refund | 4.1 |

### Этап 5: Установка и настройка

| # | Задача | Описание |
|---|--------|----------|
| 5.1 | Создать воронку 30 в Битрикс24 | Ручная настройка в UI |
| 5.2 | Запустить скрипт регистрации коннектора | `imconnector.register` + `event.bind` |
| 5.3 | Активировать коннектор в Контакт-центре | Ручная настройка в UI |
| 5.4 | Записать LINE ID в `.env` | `BITRIX_REFUND_OPEN_LINE_ID` |
| 5.5 | Добавить `BITRIX_CHAT` в `WORKER_QUEUES` env | Для workers-приложения |

---

## 13. Тестирование

### 13.1. Unit-тесты

- `RefundRequestBitrixService`: mock BitrixService, проверка логики маппинга
- `BitrixChatHandlerService`: mock em + refundBitrixService

### 13.2. Интеграционные тесты

| Сценарий | Ожидаемый результат |
|---------|-------------------|
| Создание refund request | Сделка создана в воронке 30, чат открыт, bitrix json заполнен |
| Отправка сообщения клиентом | Сообщение появляется в чате ОЛ Битрикс |
| Ответ менеджера | Сообщение сохранено с userType='manager' |
| Перемещение сделки | Статус заявки обновлён |
| Повторный webhook (дедупликация) | Сообщение не дублируется |
| Файл от клиента | Файл доступен в чате Битрикс |
| Файл от менеджера | Файл скачан и сохранён как FileEntity |
| 3 заявки от одного клиента | 3 сделки + 3 независимых чата |
| API rate limit exceeded | Job retry с backoff |
| Expired token | Авто-обновление + повторный запрос |

---

## 14. Мониторинг

- **Bull Board** (`apps/bull-board`): добавить очередь `BITRIX_CHAT` в конфиг
- **Логирование**: все операции через `Logger` с префиксами `[BITRIX_CHAT]`
- **Метрики**: количество failed jobs, средняя latency обработки
