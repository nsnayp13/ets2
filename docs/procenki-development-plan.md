# План разработки "Умного помощника для проценок"

## 📋 Исходные требования от заказчика

### Концепция системы

Это **умный помощник**, который помогает менеджерам по продажам оформлять заказы через интерактивное взаимодействие с AI.

### 1. Список товаров

Список товаров можно заполнить двумя способами:

**Вручную:**
- Поиск товаров по артикулу через существующий функционал

**Через AI-ассистента:**
- Отправить аудио сообщение (до 1 минуты)
- Написать текст в чат
- Отправить фото/изображение

**Обработка разных типов ввода:**
- **Текст/Аудио** → отправить в ChatGPT API для анализа
- **Изображение** → отправить в Amazon AI (или OpenAI Vision) для анализа изображения
  - Извлечь артикулы товаров
  - Если есть таблица → распознать "артикул - количество"
  - Далее отправить результат в ChatGPT для структурирования
- ChatGPT анализирует намерение менеджера и если нужно добавить товары:
  - Выполняет `productSearch` по распознанным артикулам
  - Добавляет найденные товары в список выше

### 2. Чат

**Умный чат** с мультимодальным вводом:

**Типы ввода:**
- Аудио (до 1 минуты)
- Фото/изображения
- Текст

**Логика работы:**
- При отправке нового сообщения → отправляются все предыдущие текстовые сообщения в GPT
- Для текущего сообщения → добавляются вложения (аудио/фото) + текст
- ChatGPT решает как взаимодействовать с тем, что пишет менеджер
- GPT может возвращать **tools** для вызова нашего API:
  - Добавить товары
  - Удалить товары
  - Добавить товары в корзину

**Хранение в базе:**
- Сохранять ТОЛЬКО ввод пользователя и ответ GPT
- Промежуточные вызовы tools НЕ сохранять
- Хранить аудио, текст и фото как attachments

### 3. Правая панель (3 режима работы)

Правая панель имеет **три режима отображения**:

1. **Режим "Предложения"** - показывает предложения по выбранному товару (offers)
2. **Режим "Корзина"** - показывает всю корзину для оформления в заказ
3. **Режим "Изображения"** - показывает все изображения из чата для просмотра
4. **Пустой режим** - когда ничего не выбрано

### 4. Работа с данными

**Хранение в базе данных:**
- `OfferRequestEntity` - сущность проценки
- Сообщения чата (только ввод пользователя + ответ GPT)
- Список товаров с их `hitId` (hit создается один раз для одного товара на одну проценку)
- **НЕ хранить** offers из offerList - они запрашиваются динамически

**Корзина:**
- Для каждой OfferRequest выделяется специальная корзина (Basket)
- Корзина закреплена за OfferRequest и не может меняться
- Это гарантирует изоляцию между разными проценками

**Роутинг:**
- Роут может принимать `id` проценки: `/admin/procenki/:id?`
- Если `id` передан → загрузить все данные:
  - Все сообщения чата
  - Все товары
  - Корзину
  - По всем товарам снова сделать offers для получения свежих предложений
- Если `id` не передан → создать новую проценку

### 5. Workflow использования

1. Менеджер открывает страницу проценки
2. Добавляет товары вручную ИЛИ через чат:
   - Говорит голосом: "Добавь артикул 12345 бренда Bosch, 2 штуки"
   - Отправляет фото таблицы с артикулами
   - Пишет текстом список товаров
3. AI распознает намерение и добавляет товары через API
4. Менеджер кликает на товар → видит предложения (offers)
5. Добавляет нужные предложения в корзину
6. Переключается в режим "Корзина" → проверяет итоговую сумму
7. Оформляет заказ

---

## Обзор системы

**Цель:** Создать интеллектуального помощника для менеджеров по продажам, который помогает оформлять заказы через естественное взаимодействие (текст, аудио, фото).

### Основные компоненты

1. **Список товаров** - управление товарами для проценки
2. **Умный чат** - AI-ассистент с поддержкой мультимодального ввода
3. **Правая панель** - отображение предложений/корзины/изображений (3 режима)

---

## Архитектура данных

### Новые сущности (Backend)

#### 1. OfferRequestEntity
**Расположение:** `lib/service/src/lib/offer-request/offer-request.entity.ts`

**Поля:**
- `id` (PrimaryKey, int8) - ID проценки
- `title` (string, nullable) - Название проценки
- `dateCreate` (Date) - Дата создания
- `dateModified` (Date) - Дата последнего изменения
- `account` (ManyToOne → AccountEntity) - Пользователь/аккаунт
- `basket` (OneToOne → BasketEntity) - Закрепленная корзина
- `status` (enum: 'draft', 'active', 'completed', 'cancelled') - Статус проценки
- `items` (OneToMany → OfferRequestItemEntity) - Товары в проценке
- `messages` (OneToMany → OfferRequestMessageEntity) - История чата

**Связи:**
- Один OfferRequest → Одна уникальная Basket (создается автоматически)
- Один OfferRequest → Множество OfferRequestItem
- Один OfferRequest → Множество OfferRequestMessage

---

#### 2. OfferRequestItemEntity
**Расположение:** `lib/service/src/lib/offer-request/offer-request-item.entity.ts`

**Поля:**
- `id` (PrimaryKey, int8)
- `offerRequest` (ManyToOne → OfferRequestEntity)
- `product` (ManyToOne → ProductEntity) - Товар
- `hit` (ManyToOne → HitEntity) - Hit для товара (важно!)
- `quantity` (number) - Количество
- `dateCreate` (Date)
- `order` (number) - Порядок отображения

**Связи:**
- Множество OfferRequestItem → Один OfferRequest
- Один OfferRequestItem → Один Hit (обязательно, для получения offers)
- Один OfferRequestItem → Один Product

---

#### 3. OfferRequestMessageEntity
**Расположение:** `lib/service/src/lib/offer-request/offer-request-message.entity.ts`

**Поля:**
- `id` (PrimaryKey, int8)
- `offerRequest` (ManyToOne → OfferRequestEntity)
- `role` (enum: 'user', 'assistant') - Роль отправителя
- `content` (text) - Текст сообщения (ввод пользователя или ответ GPT)
- `attachmentType` (enum: 'none', 'image', 'audio') - Тип вложения
- `attachmentUrl` (string, nullable) - URL вложения (если есть)
- `dateCreate` (Date)

**Особенности:**
- Сохраняем ТОЛЬКО финальные сообщения: ввод пользователя и ответ GPT
- Промежуточные вызовы tools (function calls) НЕ сохраняем
- Вложения (аудио/фото) сохраняются как файлы, URL записывается в `attachmentUrl`

---

## Этапы разработки

---

## ЭТАП 1: Backend - Сущности и базовые сервисы

### Задача 1.1: Создание миграции базы данных

**Действия:**
1. Создать миграцию для трех новых таблиц:
   - `offer_request` (схема `ordr`)
   - `offer_request_item` (схема `ordr`)
   - `offer_request_message` (схема `ordr`)
2. Добавить индексы:
   - `offer_request.account_id`
   - `offer_request.basket_id` (UNIQUE)
   - `offer_request_item.offer_request_id`
   - `offer_request_item.hit_id`
   - `offer_request_message.offer_request_id`
   - `offer_request_message.date_create`
3. Добавить enum типы:
   - `offer_request_status` ('draft', 'active', 'completed', 'cancelled')
   - `message_role` ('user', 'assistant')
   - `attachment_type` ('none', 'image', 'audio')

**Файлы:**
- `lib/migrations/src/MigrationXXXXX-offer-request.ts`

---

### Задача 1.2: Entity классы

**Действия:**
1. Создать `OfferRequestEntity` с декораторами MikroORM
2. Создать `OfferRequestItemEntity` с декораторами MikroORM
3. Создать `OfferRequestMessageEntity` с декораторами MikroORM
4. Настроить связи между сущностями
5. Добавить Repository классы для каждой сущности

**Файлы:**
- `lib/service/src/lib/offer-request/offer-request.entity.ts`
- `lib/service/src/lib/offer-request/offer-request.repository.ts`
- `lib/service/src/lib/offer-request/offer-request-item.entity.ts`
- `lib/service/src/lib/offer-request/offer-request-item.repository.ts`
- `lib/service/src/lib/offer-request/offer-request-message.entity.ts`
- `lib/service/src/lib/offer-request/offer-request-message.repository.ts`

---

### Задача 1.3: Types для сущностей

**Действия:**
1. Создать TypeScript типы для CRUD операций (без GraphQL декораторов)
2. Типы для фильтров

**Файлы:**
- `lib/service/src/lib/offer-request/offer-request.types.ts`

**Типы:**
```typescript
export type CreateOfferRequestType = {
  title?: string;
  accountId: number;
};

export type UpdateOfferRequestType = {
  title?: string;
  status?: 'draft' | 'active' | 'completed' | 'cancelled';
};

export type OfferRequestFilterType = {
  id?: number;
  accountId?: number;
  status?: 'draft' | 'active' | 'completed' | 'cancelled';
};

export type CreateOfferRequestItemType = {
  offerRequestId: number;
  productId: number;
  hitId: number;
  quantity: number;
  order?: number;
};

export type CreateOfferRequestMessageType = {
  offerRequestId: number;
  role: 'user' | 'assistant';
  content: string;
  attachmentType?: 'none' | 'image' | 'audio';
  attachmentUrl?: string;
};
```

---

### Задача 1.4: Repository методы

**Действия:**
1. Реализовать `filter()` метод в каждом Repository
2. Методы НЕ должны делать `populate()` - это делается снаружи
3. Добавить специфические методы (например, получить последние N сообщений)

**Методы:**
- `OfferRequestRepository.filter(filter: OfferRequestFilterType): Promise<OfferRequestEntity[]>`
- `OfferRequestItemRepository.filter(filter: {...}): Promise<OfferRequestItemEntity[]>`
- `OfferRequestMessageRepository.filter(filter: {...}): Promise<OfferRequestMessageEntity[]>`
- `OfferRequestMessageRepository.getRecentMessages(offerRequestId: number, limit: number): Promise<OfferRequestMessageEntity[]>`

---

### Задача 1.5: Service слой

**Действия:**
1. Создать `OfferRequestService` с бизнес-логикой
2. Реализовать CRUD операции через Repository
3. Реализовать метод создания проценки (с автоматическим созданием basket)
4. Реализовать методы управления товарами
5. Реализовать методы управления сообщениями

**Файлы:**
- `lib/service/src/lib/offer-request/offer-request.service.ts`

**Ключевые методы:**
```typescript
class OfferRequestService {
  // Создание проценки (автоматически создает basket)
  async create(data: CreateOfferRequestType): Promise<OfferRequestEntity>;
  
  // Загрузка проценки со всеми данными
  async getById(id: number): Promise<OfferRequestEntity | null>;
  
  // Добавление товара в проценку
  async addItem(data: CreateOfferRequestItemType): Promise<OfferRequestItemEntity>;
  
  // Удаление товара из проценки
  async removeItem(itemId: number): Promise<void>;
  
  // Добавление сообщения
  async addMessage(data: CreateOfferRequestMessageType): Promise<OfferRequestMessageEntity>;
  
  // Получение истории чата
  async getMessages(offerRequestId: number, limit?: number): Promise<OfferRequestMessageEntity[]>;
}
```

---

## ЭТАП 2: Backend - GraphQL API

### Задача 2.1: Output модели

**Действия:**
1. Создать GraphQL ObjectType для всех сущностей
2. Только примитивы и ID (без вложенных объектов)
3. FK преобразуются в ID поля

**Файлы:**
- `apps/back/src/app/api/offer-request/model/offer-request.output.ts`
- `apps/back/src/app/api/offer-request/model/offer-request-item.output.ts`
- `apps/back/src/app/api/offer-request/model/offer-request-message.output.ts`

**Пример:**
```typescript
@ObjectType()
export class OfferRequestOutput {
  @Field() id: number;
  @Field({ nullable: true }) title?: string;
  @Field() dateCreate: Date;
  @Field() dateModified: Date;
  @Field() accountId: number;
  @Field() basketId: number;
  @Field() status: string;
}
```

---

### Задача 2.2: Input модели

**Действия:**
1. Создать InputType для создания/обновления
2. Имплементировать Type из lib/service
3. Добавить валидацию через class-validator

**Файлы:**
- `apps/back/src/app/api/offer-request/model/offer-request-create.input.ts`
- `apps/back/src/app/api/offer-request/model/offer-request-update.input.ts`
- `apps/back/src/app/api/offer-request/model/offer-request-filter.input.ts`
- `apps/back/src/app/api/offer-request/model/offer-request-item-create.input.ts`
- `apps/back/src/app/api/offer-request/model/offer-request-message-create.input.ts`

---

### Задача 2.3: Mappers

**Действия:**
1. Создать синхронные мапперы Entity → Output
2. FK → ID преобразование
3. БЕЗ запросов к БД внутри мапперов

**Файлы:**
- `apps/back/src/app/api/offer-request/mappers/offer-request-output.mapper.ts`
- `apps/back/src/app/api/offer-request/mappers/offer-request-item-output.mapper.ts`
- `apps/back/src/app/api/offer-request/mappers/offer-request-message-output.mapper.ts`

---

### Задача 2.4: Resolver

**Действия:**
1. Создать Resolver с Query и Mutation
2. Добавить @ResolveField для связей
3. Использовать DataLoader для N+1 проблемы

**Файлы:**
- `apps/back/src/app/api/offer-request/offer-request.resolver.ts`

**Query:**
- `offerRequest(id: Int!): OfferRequestOutput` - Получить одну проценку
- `offerRequests(filter: OfferRequestFilterInput): [OfferRequestOutput!]!` - Список проценок

**Mutation:**
- `createOfferRequest(input: CreateOfferRequestInput!): OfferRequestOutput!`
- `updateOfferRequest(id: Int!, input: UpdateOfferRequestInput!): OfferRequestOutput!`
- `deleteOfferRequest(id: Int!): Boolean!`
- `addOfferRequestItem(input: CreateOfferRequestItemInput!): OfferRequestItemOutput!`
- `removeOfferRequestItem(id: Int!): Boolean!`
- `addOfferRequestMessage(input: CreateOfferRequestMessageInput!): OfferRequestMessageOutput!`

**ResolveField:**
- `basket(parent: OfferRequestOutput): BasketOutput` - Корзина
- `items(parent: OfferRequestOutput): [OfferRequestItemOutput!]!` - Товары
- `messages(parent: OfferRequestOutput, limit?: Int): [OfferRequestMessageOutput!]!` - Сообщения

---

### Задача 2.5: DataLoaders

**Действия:**
1. Создать DataLoader для загрузки items по offerRequestId
2. Создать DataLoader для загрузки messages по offerRequestId

**Файлы:**
- `apps/back/src/app/api/offer-request/loaders/offer-request-items.loader.ts`
- `apps/back/src/app/api/offer-request/loaders/offer-request-messages.loader.ts`

---

## ЭТАП 3: Backend - AI Integration

### Задача 3.1: Расширение ChatGptService для tools (function calling)

**Действия:**
1. Добавить поддержку function calling в `ChatGptService`
2. Обработка tool calls в ответе ChatGPT
3. Методы для повторной отправки с результатами tool calls

**Файлы:**
- `lib/service/src/lib/chatgpt/chatgpt.service.ts` (расширить)
- `lib/service/src/lib/chatgpt/chatgpt.interface.ts` (добавить типы для tools)

**Новые типы:**
```typescript
export interface ChatGptTool {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: Record<string, any>;
  };
}

export interface ChatGptToolCall {
  id: string;
  type: 'function';
  function: {
    name: string;
    arguments: string;
  };
}
```

**Новый метод:**
```typescript
async sendMessageWithTools(
  messages: ChatGptMessage[],
  tools: ChatGptTool[],
  options?: ChatGptServiceOptions
): Promise<{
  content?: string;
  toolCalls?: ChatGptToolCall[];
}>
```

---

### Задача 3.2: Аудио транскрипция (OpenAI Whisper API)

**Действия:**
1. Добавить метод для транскрипции аудио через OpenAI Whisper API
2. Поддержка различных форматов (mp3, wav, ogg, webm)
3. Загрузка файла и получение текста

**Файлы:**
- `lib/service/src/lib/chatgpt/chatgpt.service.ts` (расширить)

**Новый метод:**
```typescript
async transcribeAudio(audioBuffer: Buffer, format: string): Promise<string>
```

---

### Задача 3.3: Анализ изображений (OpenAI Vision API)

**Действия:**
1. Добавить метод для анализа изображений через GPT-4 Vision
2. Специальный промпт для извлечения артикулов из фото
3. Возврат структурированных данных (артикул → количество)

**Файлы:**
- `lib/service/src/lib/chatgpt/chatgpt.service.ts` (расширить)

**Новый метод:**
```typescript
async analyzeImageForProducts(imageBuffer: Buffer): Promise<{
  products: Array<{ article: string; brand?: string; quantity?: number }>;
}>
```

---

### Задача 3.4: OfferRequestAIService - оркестратор AI логики

**Действия:**
1. Создать сервис-оркестратор для работы с AI в контексте проценок
2. Обработка входящих сообщений (текст/аудио/фото)
3. Координация вызовов tools
4. Сохранение истории чата

**Файлы:**
- `lib/service/src/lib/offer-request/offer-request-ai.service.ts`

**Ключевые методы:**
```typescript
class OfferRequestAIService {
  // Обработка сообщения пользователя (текст/аудио/фото)
  async processUserMessage(input: {
    offerRequestId: number;
    text?: string;
    audioFile?: { buffer: Buffer; format: string };
    imageFile?: { buffer: Buffer };
  }): Promise<string>; // Возвращает ответ ассистента
  
  // Выполнение tool call от GPT
  private async executeToolCall(toolCall: ChatGptToolCall, offerRequestId: number): Promise<any>;
  
  // Конвертация истории сообщений в формат ChatGPT
  private convertMessagesToGPTFormat(messages: OfferRequestMessageEntity[]): ChatGptMessage[];
}
```

**Tools для ChatGPT:**
1. `addProduct` - добавить товар в список
   - Параметры: `article: string, brand?: string, quantity?: number`
2. `removeProduct` - удалить товар из списка
   - Параметры: `itemId: number`
3. `addToBasket` - добавить товар в корзину
   - Параметры: `itemId: number, offerId: number, quantity: number`
4. `searchProduct` - поиск товара по артикулу
   - Параметры: `query: string`

---

### Задача 3.5: Хранилище файлов

**Действия:**
1. Создать сервис для сохранения файлов (аудио/фото)
2. Генерация уникальных имен файлов
3. Сохранение в локальную директорию или S3 (в зависимости от конфигурации)

**Файлы:**
- `lib/service/src/lib/file-storage/file-storage.service.ts`

**Методы:**
```typescript
class FileStorageService {
  async saveFile(buffer: Buffer, type: 'audio' | 'image'): Promise<string>; // Возвращает URL
  async deleteFile(url: string): Promise<void>;
}
```

---

## ЭТАП 4: Backend - GraphQL Mutations для AI

### Задача 4.1: Mutation для отправки сообщений

**Действия:**
1. Добавить Mutation для отправки сообщения в чат
2. Поддержка мультимодального ввода (текст + файл)
3. Обработка через `OfferRequestAIService`
4. Возврат ответа ассистента

**Файлы:**
- `apps/back/src/app/api/offer-request/offer-request.resolver.ts` (расширить)
- `apps/back/src/app/api/offer-request/model/send-message.input.ts`

**Mutation:**
```graphql
sendOfferRequestMessage(
  offerRequestId: Int!,
  text: String,
  audioFile: Upload,
  imageFile: Upload
): OfferRequestMessageOutput!
```

**Upload scalar:**
- Использовать `graphql-upload` для загрузки файлов

---

## ЭТАП 5: Frontend - Сервисы и Фасады

### Задача 5.1: GraphQL запросы и мутации

**Действия:**
1. Создать GraphQL queries для загрузки проценки
2. Создать mutations для CRUD операций
3. Добавить фрагменты для переиспользования

**Файлы:**
- `apps/front/src/app/pages/admin/procenki/graphql/offer-request.queries.ts`
- `apps/front/src/app/pages/admin/procenki/graphql/offer-request.mutations.ts`
- `apps/front/src/app/pages/admin/procenki/graphql/offer-request.fragments.ts`

**Queries:**
```graphql
query GetOfferRequest($id: Int!) {
  offerRequest(id: $id) {
    ...OfferRequestFragment
    basket { id sum }
    items { ...OfferRequestItemFragment }
    messages(limit: 100) { ...MessageFragment }
  }
}

query GetOfferRequests($filter: OfferRequestFilterInput) {
  offerRequests(filter: $filter) {
    ...OfferRequestFragment
  }
}
```

**Mutations:**
```graphql
mutation CreateOfferRequest($input: CreateOfferRequestInput!) {
  createOfferRequest(input: $input) {
    ...OfferRequestFragment
  }
}

mutation SendMessage(
  $offerRequestId: Int!,
  $text: String,
  $audioFile: Upload,
  $imageFile: Upload
) {
  sendOfferRequestMessage(
    offerRequestId: $offerRequestId,
    text: $text,
    audioFile: $audioFile,
    imageFile: $imageFile
  ) {
    ...MessageFragment
  }
}
```

---

### Задача 5.2: OfferRequestFacade

**Действия:**
1. Создать фасад для управления состоянием проценки
2. Signals для реактивности
3. Методы для CRUD операций
4. Кэширование данных

**Файлы:**
- `apps/front/src/app/shared/facades/offer-request.facade.ts`

**Ключевые сигналы:**
```typescript
class OfferRequestFacade {
  currentOfferRequest = signal<OfferRequestOutput | null>(null);
  items = signal<OfferRequestItemOutput[]>([]);
  messages = signal<OfferRequestMessageOutput[]>([]);
  loading = signal<boolean>(false);
  
  // Методы
  loadOfferRequest(id: number): Promise<void>;
  createOfferRequest(title?: string): Promise<OfferRequestOutput>;
  sendMessage(text?: string, file?: File): Promise<void>;
  addItem(productId: number, hitId: number, quantity: number): Promise<void>;
  removeItem(itemId: number): Promise<void>;
}
```

---

## ЭТАП 6: Frontend - Компонент ProcenkiComponent

### Задача 6.1: Интеграция с роутом

**Действия:**
1. Изменить роут для поддержки `id` параметра: `/admin/procenki/:id?`
2. При наличии `id` - загрузить существующую проценку
3. При отсутствии `id` - создать новую проценку автоматически

**Файлы:**
- `apps/front/src/app/app.routes.ts` (обновить роут)
- `apps/front/src/app/pages/admin/procenki/procenki.component.ts` (обработать параметр)

**Логика в `ngOnInit`:**
```typescript
ngOnInit() {
  const id = this.route.snapshot.paramMap.get('id');
  if (id) {
    this.loadExistingOfferRequest(+id);
  } else {
    this.createNewOfferRequest();
  }
}
```

---

### Задача 6.2: Рефакторинг управления товарами

**Действия:**
1. Заменить локальные `signal` на данные из `OfferRequestFacade`
2. При выборе товара - сохранять в `OfferRequestItem` через API
3. При удалении товара - удалять через API
4. Синхронизировать локальное состояние с сервером

**Изменения:**
- Удалить: `selectedProducts`, `productHitIds`, `productQuantities`
- Использовать: `offerRequestFacade.items()`
- После выбора товара → вызвать `offerRequestFacade.addItem()`

---

### Задача 6.3: Интеграция чата с AI

**Действия:**
1. При отправке сообщения - вызывать mutation `sendOfferRequestMessage`
2. Поддержка аудио (запись через MediaRecorder API)
3. Поддержка фото (загрузка файла)
4. Отображение ответа ассистента
5. Обновление списка товаров при изменении через AI

**Изменения в `onSendMessage()`:**
```typescript
async onSendMessage() {
  const file = this.attachedFiles[0]; // аудио или фото
  await this.offerRequestFacade.sendMessage(this.messageText, file);
  
  // Обновить список товаров (могли добавиться через AI)
  await this.offerRequestFacade.loadOfferRequest(this.currentOfferRequestId);
  
  // Обновить offers для активного товара
  if (this.activeProductIndex() !== null) {
    this.loadOfferListForProduct(...);
  }
}
```

---

### Задача 6.4: Правая панель - 3 режима

**Действия:**
1. Добавить переключатель режимов: `Предложения`, `Корзина`, `Изображения`
2. Режим "Предложения" - текущая логика с `OffersListComponent`
3. Режим "Корзина" - полная корзина для оформления в заказ
4. Режим "Изображения" - галерея изображений из чата

**Файлы:**
- `apps/front/src/app/pages/admin/procenki/procenki.component.html` (обновить шаблон)
- `apps/front/src/app/pages/admin/procenki/procenki.component.ts` (добавить режимы)

**Новые сигналы:**
```typescript
rightPanelMode = signal<'offers' | 'basket' | 'images'>('offers');
chatImages = computed(() => {
  return this.messages().filter(m => m.attachmentType === 'image');
});
```

---

### Задача 6.5: Запись аудио (MediaRecorder API)

**Действия:**
1. Добавить кнопку "Записать аудио" (вместо прикрепления файла)
2. Реализовать запись через MediaRecorder API
3. Ограничение: 1 минута (60 секунд)
4. Визуализация записи (таймер, волна)
5. Автоматическая остановка по таймауту

**Новый компонент:**
- `apps/front/src/app/shared/components/audio-recorder/audio-recorder.component.ts`

**Интеграция:**
- Добавить компонент в чат вместо кнопки "Прикрепить файл"

---

## ЭТАП 7: Frontend - Компонент корзины

### Задача 7.1: Полноценный компонент корзины

**Действия:**
1. Создать компонент для отображения полной корзины
2. Редактирование количества товаров
3. Удаление товаров
4. Итоговая сумма
5. Кнопка "Оформить заказ"

**Файлы:**
- `apps/front/src/app/shared/components/procenki-basket/procenki-basket.component.ts`
- `apps/front/src/app/shared/components/procenki-basket/procenki-basket.component.html`

**Использование:**
- В правой панели при режиме `rightPanelMode() === 'basket'`

---

## ЭТАП 8: Frontend - Компонент галереи изображений

### Задача 8.1: Галерея изображений из чата

**Действия:**
1. Создать компонент для отображения изображений из чата
2. Grid layout с превью
3. Открытие в полноэкранном режиме (lightbox)
4. Возможность скачать изображение

**Файлы:**
- `apps/front/src/app/shared/components/procenki-images/procenki-images.component.ts`
- `apps/front/src/app/shared/components/procenki-images/procenki-images.component.html`

**Использование:**
- В правой панели при режиме `rightPanelMode() === 'images'`

---

## ЭТАП 9: Тестирование и оптимизация

### Задача 9.1: Тестирование Backend API

**Действия:**
1. Unit тесты для `OfferRequestService`
2. Unit тесты для `OfferRequestAIService`
3. Integration тесты для Resolver
4. E2E тесты для mutations

**Файлы:**
- `lib/service/src/lib/offer-request/offer-request.service.spec.ts`
- `lib/service/src/lib/offer-request/offer-request-ai.service.spec.ts`
- `apps/back/src/app/api/offer-request/offer-request.resolver.spec.ts`

---

### Задача 9.2: Тестирование Frontend

**Действия:**
1. Unit тесты для `OfferRequestFacade`
2. Component тесты для `ProcenkiComponent`
3. E2E тесты для сценария "Создание проценки → Добавление товара → Отправка в корзину"

**Файлы:**
- `apps/front/src/app/shared/facades/offer-request.facade.spec.ts`
- `apps/front/src/app/pages/admin/procenki/procenki.component.spec.ts`
- `apps/front/e2e/procenki.spec.ts`

---

### Задача 9.3: Оптимизация производительности

**Действия:**
1. Оптимизация GraphQL запросов (избегать over-fetching)
2. Кэширование offers (текущая логика с TTL 1 час - ОК)
3. Debounce для поиска товаров (уже есть - 300ms)
4. Pagination для сообщений чата (если много)
5. Lazy loading для изображений в галерее

---

### Задача 9.4: Обработка ошибок

**Действия:**
1. Обработка ошибок API в фасаде
2. Показ toast-уведомлений при ошибках
3. Retry логика для критичных запросов
4. Fallback для AI (если ChatGPT недоступен)

---

## ЭТАП 10: Финализация и документация

### Задача 10.1: Документация для пользователей

**Действия:**
1. Написать руководство пользователя (как пользоваться проценками)
2. Примеры использования (как отправлять аудио, фото)
3. FAQ

**Файлы:**
- `docs/user-guide-procenki.md`

---

### Задача 10.2: Техническая документация

**Действия:**
1. Документировать архитектуру системы
2. API документация (GraphQL schema)
3. Описание AI tools и промптов
4. Диаграммы потоков данных

**Файлы:**
- `docs/procenki-architecture.md`
- `docs/procenki-ai-tools.md`

---

### Задача 10.3: Code Review и рефакторинг

**Действия:**
1. Провести code review всех изменений
2. Рефакторинг дублирующегося кода
3. Улучшение типизации
4. Добавление JSDoc комментариев

---

## Дополнительные улучшения (опционально)

### Фича 1: Экспорт проценки в PDF
- Генерация PDF с товарами и предложениями
- Отправка PDF по email клиенту

### Фича 2: Шаблоны проценок
- Сохранение шаблонов (часто используемые наборы товаров)
- Быстрое создание проценки из шаблона

### Фича 3: История изменений
- Аудит лог всех изменений в проценке
- Кто и когда добавил/удалил товар

### Фича 4: Уведомления
- Push-уведомления при ответе AI
- Email-уведомления при создании заказа из проценки

### Фича 5: Голосовой ввод в реальном времени
- WebSocket соединение для стриминга аудио
- Отображение распознанного текста в реальном времени

---

## Оценка времени разработки

| Этап | Задачи | Время (часы) |
|------|--------|--------------|
| Этап 1 | Backend - Сущности и сервисы | 16-20 |
| Этап 2 | Backend - GraphQL API | 12-16 |
| Этап 3 | Backend - AI Integration | 20-24 |
| Этап 4 | Backend - Mutations для AI | 8-10 |
| Этап 5 | Frontend - Сервисы и Фасады | 10-12 |
| Этап 6 | Frontend - ProcenkiComponent | 16-20 |
| Этап 7 | Frontend - Компонент корзины | 6-8 |
| Этап 8 | Frontend - Галерея изображений | 4-6 |
| Этап 9 | Тестирование и оптимизация | 12-16 |
| Этап 10 | Финализация и документация | 8-10 |
| **ИТОГО** | | **112-142 часа** |

**Примерно:** 3-4 недели работы (при полной занятости)

---

## Критические зависимости

1. **OpenAI API ключ** - для ChatGPT, Whisper, Vision
2. **Хранилище файлов** - локальная директория или S3
3. **graphql-upload** - для загрузки файлов в GraphQL
4. **MediaRecorder API** - для записи аудио в браузере (поддерживается современными браузерами)

---

## Риски и митигация

### Риск 1: Высокая стоимость OpenAI API
**Митигация:**
- Кэширование ответов GPT
- Ограничение длины истории чата (последние 10 сообщений)
- Использование более дешевых моделей (gpt-4o-mini вместо gpt-4)

### Риск 2: Ошибки распознавания артикулов GPT
**Митигация:**
- Добавить валидацию артикулов через `productSearch`
- Показывать пользователю найденные товары для подтверждения
- Retry логика при неудачном поиске

### Риск 3: Проблемы с загрузкой файлов
**Митигация:**
- Ограничение размера файлов (аудио 10MB, фото 5MB)
- Конвертация форматов на клиенте (если нужно)
- Показ прогресса загрузки

### Риск 4: Конфликты при одновременном редактировании проценки
**Митигация:**
- Optimistic UI updates
- Показ индикатора "кто сейчас редактирует" (опционально)
- Refresh данных при конфликте

---

## Заключение

Этот план покрывает полный цикл разработки "Умного помощника для проценок" от проектирования базы данных до финального тестирования. Следуя этому плану поэтапно, вы создадите мощный инструмент для менеджеров по продажам с интеграцией AI.

**Ключевые преимущества системы:**
- 🤖 AI-ассистент понимает естественный язык
- 🎤 Поддержка голосового ввода (1 минута)
- 📸 Распознавание товаров с фотографий
- 🔄 Автоматическое добавление товаров через AI
- 📦 Интеграция с корзиной и оформлением заказов
- 💾 Сохранение истории работы с проценкой

**Следующий шаг:** Начать с ЭТАПА 1, Задачи 1.1 - создание миграции базы данных.

