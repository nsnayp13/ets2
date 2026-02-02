# Workers - Фоновые задачи (BullMQ)

## Архитектура

Workers - это NestJS приложение для обработки фоновых задач через очередь **BullMQ**. Брокером выступает **Redis**.

### Основные компоненты

- **Processors** - обработчики задач из очередей BullMQ
- **Queues** - очереди задач в Redis
- **Cron Jobs** - периодические задачи через `@nestjs/schedule`
- **Services** - бизнес-логика обработки задач

## Запуск воркеров

### Запуск всех воркеров

```bash
yarn nx serve workers
```

### Запуск конкретных очередей

Через переменную окружения `WORKER_QUEUES` можно указать, какие модули (очереди) должны обрабатываться:

```bash
# Одна очередь
WORKER_QUEUES=ORDERS_1C yarn nx serve workers

# Несколько очередей
WORKER_QUEUES=ORDERS_1C,CALL yarn nx serve workers
```

### Доступные модули

- `order` - обработка заказов
- `order1c` - интеграция с 1С (заказы)
- `account` - обработка аккаунтов
- `bonus` - бонусная программа (LOYALTY)
- `ya-direct` - Яндекс.Директ
- `ozon` - Ozon интеграция
- `bitrix` - Bitrix24 интеграция
- `notification` - уведомления (почта, события)
- `telegram` - Telegram бот
- `one-s` - интеграция с 1С (документы, предложения)
- `avito` - Avito интеграция
- `hit` - обработка пробоев на сайте
- `call` - обработка звонков
- `mango` - интеграция с Mango (телефония)
- `winterra` - WinterraAI (транскрибация)
- `realization` - обработка реализаций
- `cron` - периодические задачи
- `price-upload` - загрузка прайс-листов
- `client-analys` - анализ взаимодействия с клиентом

## Очереди BullMQ

### Список очередей

| Очередь                   | Описание                    | Модуль          |
| ------------------------- | --------------------------- | --------------- |
| `ORDERS`                  | Обработка заказов           | `order`         |
| `ORDERS_1C`               | Интеграция заказов с 1С     | `order1c`       |
| `ACCOUNT`                 | Обработка аккаунтов         | `account`       |
| `LOYALTY`                 | Бонусная программа          | `bonus`         |
| `YADIRECT`                | Яндекс.Директ               | `ya-direct`     |
| `OZON`                    | Ozon интеграция             | `ozon`          |
| `AVITO`                   | Avito интеграция            | `avito`         |
| `NOTIFICATIONS`           | Уведомления (почта)         | `notification`  |
| `Events`                  | События системы             | `notification`  |
| `TELEGRAM`                | Telegram бот                | `telegram`      |
| `CALLS`                   | Обработка звонков           | `call`          |
| `MANGO`                   | События от Mango            | `mango`         |
| `WINTERRA`                | WinterraAI транскрибация    | `winterra`      |
| `HIT`                     | Пробои на сайте             | `hit`           |
| `REALIZATIONS`            | Реализации                  | `realization`   |
| `PRICELIST_UPLOADS`       | Загрузка прайс-листов       | `price-upload`  |
| `ONE_S`                   | Интеграция с 1С (документы) | `one-s`         |
| `ONE_S_OFFERS_PROCESSING` | Обработка предложений 1С    | `one-s`         |
| `BITRIX`                  | Bitrix24 интеграция         | `bitrix`        |
| `CLIENT_ANALYS`           | Анализ клиентов             | `client-analys` |

### Настройки очередей

Некоторые очереди имеют специальные настройки производительности:

#### NOTIFICATIONS

- `removeOnComplete: { count: 100 }` - хранить последние 100 завершенных задач
- `removeOnFail: { count: 100 }` - хранить последние 100 неудачных задач
- `attempts: 3` - 3 попытки при ошибке
- `backoff: { type: 'exponential', delay: 5000 }` - экспоненциальная задержка 5 сек

#### PRICELIST_UPLOADS

- `removeOnComplete: 1000` - хранить 1000 завершенных задач
- `removeOnFail: 1000` - хранить 1000 неудачных задач
- `attempts: 3` - 3 попытки
- `backoff: { type: 'exponential', delay: 5000 }` - экспоненциальная задержка 5 сек

#### ONE_S

- `removeOnComplete: 150` - хранить 150 завершенных задач
- `removeOnFail: 100` - хранить 100 неудачных задач
- `attempts: 5` - 5 попыток
- `backoff: { type: 'exponential', delay: 30000 }` - экспоненциальная задержка 30 сек

#### ONE_S_OFFERS_PROCESSING

- `removeOnComplete: 100` - хранить 100 завершенных задач
- `removeOnFail: 100` - хранить 100 неудачных задач
- `attempts: 5` - 5 попыток
- `backoff: { type: 'exponential', delay: 30000 }` - экспоненциальная задержка 30 сек

#### BITRIX

- `limiter: { max: 1, duration: 2000 }` - не более 1 задачи в 2 секунды (rate limiting)

## Модули и процессоры

### NotificationProcessor

**Очередь:** `NOTIFICATIONS`

Обрабатывает отправку email уведомлений через Nest Mailer.

**Задачи:**

- `account_registration_email` - письмо при регистрации аккаунта
- `email_verification_code` - код верификации email
- `welcome_email_with_password` - приветственное письмо с паролем

**Пример использования:**

```typescript
// В backend приложении
await this.notificationsQueue.add('account_registration_email', {
	email: 'user@example.com',
	title: 'Добро пожаловать!',
	content: '<h1>Вы успешно зарегистрированы</h1>',
});
```

### OrderProcessor

**Очередь:** `ORDERS`

Обрабатывает создание заказов. При создании заказа:

1. Добавляет задачи в очередь `ORDERS_1C` для интеграции с 1С
2. Отправляет уведомления в Telegram

**Задачи:**

- `ORDER` - обработка заказа

### Order1cProcessor

**Очередь:** `ORDERS_1C`

Интегрирует заказы с 1С:

- Создание документов в 1С
- Создание переходов
- Обработка ошибок и повторные попытки

### BitrixProcessor

**Очередь:** `BITRIX`

Интеграция с Bitrix24. Обрабатывает:

- Синхронизацию пользователей
- Создание лидов и сделок
- Обработку звонков
- Обработку постоянных клиентов
- Обработку заказов

**Rate Limiting:** не более 1 задачи в 2 секунды

**Задачи:**

- `SYNC_USERS` - синхронизация пользователей
- `WEBHOOK_EVENT` - обработка webhook событий
- `CREATE_LEAD_FROM_REGISTRATION` - создание лида при регистрации
- `CREATE_DEAL_FROM_MANGO_CALL` - создание сделки из звонка Mango
- `PROCESS_UNLINKED_CALL` - обработка несвязанного звонка
- `PROCESS_LOYAL_CLIENTS` - обработка постоянных клиентов
- `PROCESS_ORDERS` - обработка заказов

### MangoProcessor

**Очередь:** `MANGO`

Обрабатывает события от Mango (телефония):

- События звонков
- Связывание звонков с аккаунтами
- Отправка задач в Bitrix для создания сделок

**Задачи:**

- `MANGO_CALL_EVENT` - событие звонка от Mango

### CallProcessor

**Очередь:** `CALLS`

Обрабатывает звонки с Asterisk и Мегафон:

- Создание записей звонков
- Интеграция с Bitrix
- Интеграция с WinterraAI для транскрибации

### TelegramProcessor

**Очередь:** `TELEGRAM`

Обрабатывает задачи Telegram бота:

- Отправка уведомлений
- Обработка команд
- Уведомления о заказах

### BonusProcessor

**Очередь:** `LOYALTY`

Обрабатывает бонусную программу:

- Начисление бонусов
- Активация наград
- Обработка реализаций

### OzonProcessor

**Очередь:** `OZON`

Интеграция с Ozon:

- Обработка наград
- Синхронизация данных

### AvitoProcessor

**Очередь:** `AVITO`

Интеграция с Avito:

- Создание файлов для загрузки
- Автоматическая обработка по расписанию (каждый день в 8:00)

### Worker1cProcessor

**Очередь:** `ONE_S`, `ONE_S_OFFERS_PROCESSING`

Интеграция с 1С:

- Обработка документов
- Обработка предложений (offers)
- Синхронизация данных

### PriceUploadProcessor

**Очередь:** `PRICELIST_UPLOADS`

Обработка загрузки прайс-листов:

- Мониторинг email для новых прайс-листов
- Обработка файлов
- Определение колонок через ChatGPT
- Загрузка в NAS

### ClientAnalysProcessor

**Очередь:** `CLIENT_ANALYS`

Анализ взаимодействия с клиентом:

- Обработка событий взаимодействия
- Построение аналитики

## Cron задачи

Модуль `_cron` содержит периодические задачи:

### Каждый час

- `addLoyaltyTask` - добавление задачи активации наград бонусной программы
- `addOzonTask` - добавление задачи обработки Ozon наград
- `updateReports` - обновление отчетов (только в production)
- `processLoyalClients` - обработка постоянных клиентов Bitrix

### Каждые 3 часа

- `syncBitrixUsers` - синхронизация пользователей Bitrix24

### Каждый день в 8:00

- `addJob` (Avito) - создание файла для Avito

### Первое число месяца в полночь

- `addPlans` - добавление планов (только в production)

## Почта

Почта отправляется воркером через очередь `NOTIFICATIONS`, а брокером выступает Redis.

**Процесс:**

1. Продюсер (backend) кладёт задачу с данными письма в Redis очередь `NOTIFICATIONS`
2. `NotificationProcessor` достаёт задачу из очереди
3. Отправляет письмо через Nest Mailer

**Настройки:**

- Host, port, secure - из конфигурации `MailerConfig`
- Auth (user, pass) - из конфигурации
- From - из конфигурации

## Мониторинг

### Bull Dashboard

Дашборд для мониторинга очередей доступен по адресу:

```
http://localhost:3030/workers/queues
```

Показывает:

- Статус очередей
- Активные задачи
- Завершенные задачи
- Неудачные задачи
- Статистику обработки

### Health Check

```
GET http://localhost:3030/workers/health
```

Возвращает статус воркеров и timestamp

## Архитектура процессора

Каждый процессор наследуется от `WorkerHost` и декорируется `@Processor`:

```typescript
@Processor(BULL_QUEUES.NOTIFICATIONS)
export class NotificationProcessor extends WorkerHost {
	constructor(
		private readonly mailerService: MailerService,
		private em: EntityManager,
	) {
		super();
	}

	@CreateRequestContext()
	async process(job: Job<any>) {
		// Обработка задачи
	}
}
```

### Ключевые моменты

1. **@CreateRequestContext()** - создает контекст MikroORM для работы с БД
2. **EntityManager** - для работы с базой данных
3. **@InjectQueue()** - для добавления задач в другие очереди
4. **Job.name** - тип задачи (switch по типам)
5. **Job.data** - данные задачи

## Работа с Redis

### Подключение

Настройки подключения к Redis из `CoreConfig`:

- `redisHost` - хост Redis
- `redisPort` - порт Redis
- `redisPassword` - пароль
- `redisUsername` - пользователь

### Настройки соединения

- `maxRetriesPerRequest: null` - без ограничений на повторные попытки
- `retryStrategy` - экспоненциальная стратегия повторов
- `enableReadyCheck: true` - проверка готовности Redis
- `reconnectOnError` - автоматическое переподключение при ошибках

## Разработка

### Структура модуля

```
apps/workers/src/app/modules/[module-name]/
├── [module-name].module.ts      # Модуль NestJS
├── [module-name].processor.ts   # Процессор очереди
└── services/                     # Сервисы бизнес-логики (опционально)
    └── [service-name].service.ts
```

### Создание нового процессора

1. Создать модуль:

```typescript
@Module({
	imports: [ServiceModule, BullModule.registerQueue({ name: BULL_QUEUES.MY_QUEUE })],
	providers: [MyProcessor],
})
export class MyModule {}
```

2. Создать процессор:

```typescript
@Processor(BULL_QUEUES.MY_QUEUE)
export class MyProcessor extends WorkerHost {
	constructor(private em: EntityManager) {
		super();
	}

	@CreateRequestContext()
	async process(job: Job) {
		switch (job.name) {
			case 'MY_JOB':
				return this.processMyJob(job);
			default:
				throw new Error(`Unknown job: ${job.name}`);
		}
	}
}
```

3. Добавить в `app.module.ts`:

```typescript
[MODULE_NAMES.MY_MODULE]: {
  class: MyModule,
  queues: [BULL_QUEUES.MY_QUEUE],
}
```

4. Добавить в `MODULE_NAMES` enum

## Отладка

### Логирование

Все процессоры используют `Logger` из `@nestjs/common`:

```typescript
private logger = new Logger(MyProcessor.name);
this.logger.log('Информация');
this.logger.error('Ошибка', error.stack);
this.logger.debug('Отладка');
```

### Переменные окружения

- `WORKER_QUEUES` - список очередей для запуска (через запятую)
- `NODE_ENV` - окружение (development/production)
- `TZ=Europe/Moscow` - часовой пояс

### Проверка работы

1. Проверить подключение к Redis
2. Проверить логи воркеров
3. Проверить Bull Dashboard
4. Проверить наличие задач в очереди через Redis CLI

## Производительность

### Рекомендации

1. **Rate Limiting** - использовать для API с ограничениями (например, Bitrix)
2. **Retry Strategy** - настраивать количество попыток и задержки
3. **Remove On Complete/Fail** - ограничивать хранение истории задач
4. **Concurrency** - настраивать параллельную обработку через опции процессора
5. **Batch Processing** - группировать задачи для массовой обработки

### Оптимизация

- Использовать `em.clear()` после больших операций для освобождения памяти
- Использовать `populate` только для необходимых связей
- Использовать батчинг для массовых операций
- Мониторить использование памяти и CPU
