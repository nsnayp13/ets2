# Чек-лист задач: Умный помощник для проценок

## 💡 Исходная концепция

**Идея:** Умный помощник для менеджеров по продажам, который понимает естественный язык и помогает оформлять заказы.

### Ключевые возможности:

1. **Список товаров** - заполнение вручную или через AI (текст/голос/фото)
2. **Умный чат** - принимает аудио (до 1 мин), фото или текст
   - ChatGPT анализирует намерение менеджера
   - Может вызывать наше API через tools (добавить/удалить товары, добавить в корзину)
   - Отправляет всю историю чата при каждом новом сообщении
   - В базе хранит только ввод пользователя + ответ GPT (без промежуточных tool calls)
3. **Правая панель** - 3 режима:
   - Предложения по товарам (offers)
   - Корзина для оформления заказа
   - Галерея изображений из чата
4. **Данные в БД:**
   - OfferRequest (проценка)
   - Сообщения чата
   - Товары с hitId (hit создается один раз на товар)
   - Специальная корзина (закреплена за проценкой)
   - Offers НЕ хранятся (запрашиваются динамически)
5. **Роут с параметром:** `/admin/procenki/:id?`
   - С id → загрузить все данные + свежие offers
   - Без id → создать новую проценку

---

## 📋 Общая информация

**Проект:** Интеллектуальный помощник для менеджеров по продажам  
**Цель:** Автоматизация работы с проценками через AI (текст, голос, фото)  
**Срок:** 3-4 недели (112-142 часа)

---

## 🗄️ BACKEND: База данных и Entity

### ✅ БД-1: Миграция для новых таблиц
- [ ] Создать таблицу `ordr.offer_request`
  - id, title, date_create, date_modified, account_id, basket_id, status
- [ ] Создать таблицу `ordr.offer_request_item`
  - id, offer_request_id, product_id, hit_id, quantity, order, date_create
- [ ] Создать таблицу `ordr.offer_request_message`
  - id, offer_request_id, role, content, attachment_type, attachment_url, date_create
- [ ] Добавить индексы для FK и дат
- [ ] Добавить enum типы (статусы, роли, типы вложений)
- [ ] **Файл:** `lib/migrations/src/MigrationXXXXX-offer-request.ts`

### ✅ БД-2: Entity классы
- [ ] Создать `OfferRequestEntity` с декораторами MikroORM
- [ ] Создать `OfferRequestItemEntity` с декораторами MikroORM
- [ ] Создать `OfferRequestMessageEntity` с декораторами MikroORM
- [ ] Настроить связи OneToMany, ManyToOne, OneToOne
- [ ] **Файлы:** `lib/service/src/lib/offer-request/*.entity.ts`

### ✅ БД-3: Repository классы
- [ ] Создать `OfferRequestRepository` с методом `filter()`
- [ ] Создать `OfferRequestItemRepository` с методом `filter()`
- [ ] Создать `OfferRequestMessageRepository` с методами `filter()` и `getRecentMessages()`
- [ ] **Файлы:** `lib/service/src/lib/offer-request/*.repository.ts`

### ✅ БД-4: TypeScript типы (lib/service)
- [ ] Создать типы Create/Update/Filter для OfferRequest
- [ ] Создать типы Create для OfferRequestItem
- [ ] Создать типы Create для OfferRequestMessage
- [ ] **Файл:** `lib/service/src/lib/offer-request/offer-request.types.ts`

---

## 🔧 BACKEND: Сервисы

### ✅ SERV-1: OfferRequestService (CRUD)
- [ ] Метод `create()` - создание проценки с автосозданием basket
- [ ] Метод `getById()` - загрузка проценки
- [ ] Метод `addItem()` - добавить товар
- [ ] Метод `removeItem()` - удалить товар
- [ ] Метод `addMessage()` - добавить сообщение
- [ ] Метод `getMessages()` - получить историю чата
- [ ] **Файл:** `lib/service/src/lib/offer-request/offer-request.service.ts`

### ✅ SERV-2: FileStorageService
- [ ] Метод `saveFile()` - сохранить файл (аудио/фото)
- [ ] Метод `deleteFile()` - удалить файл
- [ ] Настройка путей сохранения (локально или S3)
- [ ] **Файл:** `lib/service/src/lib/file-storage/file-storage.service.ts`

---

## 🤖 BACKEND: AI Integration

### ✅ AI-1: Расширение ChatGptService
- [ ] Добавить поддержку function calling (tools)
- [ ] Метод `sendMessageWithTools()` для вызова tools
- [ ] Обработка `tool_calls` в ответе ChatGPT
- [ ] Типы: `ChatGptTool`, `ChatGptToolCall`
- [ ] **Файл:** `lib/service/src/lib/chatgpt/chatgpt.service.ts`

### ✅ AI-2: Транскрипция аудио (Whisper API)
- [ ] Метод `transcribeAudio(buffer, format)` для конвертации аудио в текст
- [ ] Поддержка форматов: mp3, wav, ogg, webm
- [ ] **Файл:** `lib/service/src/lib/chatgpt/chatgpt.service.ts`

### ✅ AI-3: Анализ изображений (GPT-4 Vision)
- [ ] Метод `analyzeImageForProducts(buffer)` для извлечения артикулов из фото
- [ ] Промпт для распознавания таблиц артикулов
- [ ] Возврат структурированных данных: `{ article, brand, quantity }[]`
- [ ] **Файл:** `lib/service/src/lib/chatgpt/chatgpt.service.ts`

### ✅ AI-4: OfferRequestAIService (оркестратор)
- [ ] Метод `processUserMessage()` - обработка текста/аудио/фото
- [ ] Приватный метод `executeToolCall()` - выполнение tool от GPT
- [ ] Приватный метод `convertMessagesToGPTFormat()` - конвертация истории
- [ ] Определить 4 tools для GPT:
  - `addProduct(article, brand, quantity)`
  - `removeProduct(itemId)`
  - `addToBasket(itemId, offerId, quantity)`
  - `searchProduct(query)`
- [ ] Сохранение только финальных сообщений (user + assistant)
- [ ] **Файл:** `lib/service/src/lib/offer-request/offer-request-ai.service.ts`

---

## 🌐 BACKEND: GraphQL API

### ✅ GQL-1: Output модели
- [ ] `OfferRequestOutput` (только примитивы + ID)
- [ ] `OfferRequestItemOutput`
- [ ] `OfferRequestMessageOutput`
- [ ] **Файлы:** `apps/back/src/app/api/offer-request/model/*.output.ts`

### ✅ GQL-2: Input модели
- [ ] `CreateOfferRequestInput` (имплементирует Type из lib/service)
- [ ] `UpdateOfferRequestInput`
- [ ] `OfferRequestFilterInput` (все поля опциональны)
- [ ] `CreateOfferRequestItemInput`
- [ ] `CreateOfferRequestMessageInput`
- [ ] Добавить валидацию через class-validator
- [ ] **Файлы:** `apps/back/src/app/api/offer-request/model/*.input.ts`

### ✅ GQL-3: Mappers
- [ ] `OfferRequestOutputMapper.map(entity)` - синхронный маппер
- [ ] `OfferRequestItemOutputMapper.map(entity)`
- [ ] `OfferRequestMessageOutputMapper.map(entity)`
- [ ] **Файлы:** `apps/back/src/app/api/offer-request/mappers/*.mapper.ts`

### ✅ GQL-4: Resolver (Query + Mutation)
- [ ] **Query:**
  - `offerRequest(id)` - получить одну проценку
  - `offerRequests(filter)` - список проценок
- [ ] **Mutation:**
  - `createOfferRequest(input)`
  - `updateOfferRequest(id, input)`
  - `deleteOfferRequest(id)`
  - `addOfferRequestItem(input)`
  - `removeOfferRequestItem(id)`
  - `sendOfferRequestMessage(offerRequestId, text, audioFile, imageFile)`
- [ ] **ResolveField:**
  - `basket(parent)` - корзина
  - `items(parent)` - товары
  - `messages(parent, limit)` - сообщения
- [ ] **Файл:** `apps/back/src/app/api/offer-request/offer-request.resolver.ts`

### ✅ GQL-5: DataLoaders
- [ ] `OfferRequestItemsLoader` - батчинг загрузки items
- [ ] `OfferRequestMessagesLoader` - батчинг загрузки messages
- [ ] **Файлы:** `apps/back/src/app/api/offer-request/loaders/*.loader.ts`

### ✅ GQL-6: Upload файлов
- [ ] Настроить `graphql-upload` для загрузки файлов
- [ ] Добавить scalar `Upload` в схему
- [ ] Обработка файлов в mutation `sendOfferRequestMessage`

---

## 💻 FRONTEND: Сервисы и запросы

### ✅ FE-1: GraphQL операции
- [ ] Написать queries:
  - `GetOfferRequest(id)` с фрагментами
  - `GetOfferRequests(filter)`
- [ ] Написать mutations:
  - `CreateOfferRequest(input)`
  - `SendMessage(offerRequestId, text, audioFile, imageFile)`
  - `AddOfferRequestItem(input)`
  - `RemoveOfferRequestItem(id)`
- [ ] Создать фрагменты для переиспользования
- [ ] **Файлы:** `apps/front/src/app/pages/admin/procenki/graphql/*.ts`

### ✅ FE-2: OfferRequestFacade
- [ ] Signals:
  - `currentOfferRequest`
  - `items`
  - `messages`
  - `loading`
- [ ] Методы:
  - `loadOfferRequest(id)`
  - `createOfferRequest(title?)`
  - `sendMessage(text?, file?)`
  - `addItem(productId, hitId, quantity)`
  - `removeItem(itemId)`
- [ ] **Файл:** `apps/front/src/app/shared/facades/offer-request.facade.ts`

---

## 🎨 FRONTEND: UI компоненты

### ✅ UI-1: ProcenkiComponent - Роутинг
- [ ] Обновить роут: `/admin/procenki/:id?`
- [ ] В `ngOnInit()` проверить наличие `id` параметра
- [ ] Если `id` есть → загрузить существующую проценку
- [ ] Если `id` нет → создать новую проценку автоматически
- [ ] **Файл:** `apps/front/src/app/pages/admin/procenki/procenki.component.ts`

### ✅ UI-2: ProcenkiComponent - Управление товарами
- [ ] Заменить локальные signals на `offerRequestFacade.items()`
- [ ] При выборе товара → вызвать `facade.addItem()`
- [ ] При удалении товара → вызвать `facade.removeItem()`
- [ ] Синхронизация с сервером после каждого изменения
- [ ] **Файл:** `apps/front/src/app/pages/admin/procenki/procenki.component.ts`

### ✅ UI-3: ProcenkiComponent - Интеграция чата с AI
- [ ] Обновить `onSendMessage()`:
  - Вызвать `facade.sendMessage(text, file)`
  - Дождаться ответа ассистента
  - Обновить список товаров (могли добавиться через AI)
  - Обновить offers для активного товара
- [ ] Добавить поддержку аудио файлов (запись)
- [ ] Добавить поддержку фото файлов
- [ ] Отображение ответа ассистента в чате
- [ ] **Файл:** `apps/front/src/app/pages/admin/procenki/procenki.component.ts`

### ✅ UI-4: Правая панель - 3 режима
- [ ] Добавить переключатель режимов:
  - `'offers'` - Предложения (текущая логика)
  - `'basket'` - Полная корзина
  - `'images'` - Галерея изображений из чата
- [ ] Signal `rightPanelMode = signal<'offers' | 'basket' | 'images'>('offers')`
- [ ] Computed `chatImages()` для фильтрации изображений
- [ ] **Файл:** `apps/front/src/app/pages/admin/procenki/procenki.component.html`

### ✅ UI-5: AudioRecorderComponent (запись аудио)
- [ ] Кнопка "Записать голосовое сообщение"
- [ ] Использование MediaRecorder API
- [ ] Ограничение: 1 минута (60 секунд)
- [ ] Визуализация: таймер + индикатор записи
- [ ] Автоостановка по таймауту
- [ ] Конвертация в Blob для отправки
- [ ] **Файлы:**
  - `apps/front/src/app/shared/components/audio-recorder/audio-recorder.component.ts`
  - `apps/front/src/app/shared/components/audio-recorder/audio-recorder.component.html`

### ✅ UI-6: ProcenkiBasketComponent (полная корзина)
- [ ] Отображение всех товаров из basket
- [ ] Редактирование количества
- [ ] Удаление товаров
- [ ] Итоговая сумма
- [ ] Кнопка "Оформить заказ"
- [ ] **Файлы:**
  - `apps/front/src/app/shared/components/procenki-basket/procenki-basket.component.ts`
  - `apps/front/src/app/shared/components/procenki-basket/procenki-basket.component.html`

### ✅ UI-7: ProcenkiImagesComponent (галерея)
- [ ] Grid layout с превью изображений
- [ ] Открытие в полноэкранном режиме (lightbox)
- [ ] Возможность скачать изображение
- [ ] **Файлы:**
  - `apps/front/src/app/shared/components/procenki-images/procenki-images.component.ts`
  - `apps/front/src/app/shared/components/procenki-images/procenki-images.component.html`

---

## 🧪 ТЕСТИРОВАНИЕ

### ✅ TEST-1: Backend Unit тесты
- [ ] `OfferRequestService.spec.ts` - тесты CRUD операций
- [ ] `OfferRequestAIService.spec.ts` - тесты AI логики
- [ ] `ChatGptService.spec.ts` - тесты новых методов (tools, audio, vision)

### ✅ TEST-2: Backend Integration тесты
- [ ] `OfferRequestResolver.spec.ts` - тесты GraphQL API
- [ ] Тесты mutations с загрузкой файлов

### ✅ TEST-3: Frontend Unit тесты
- [ ] `OfferRequestFacade.spec.ts` - тесты фасада
- [ ] `ProcenkiComponent.spec.ts` - тесты компонента

### ✅ TEST-4: E2E тесты
- [ ] Сценарий: Создание проценки → Добавление товара → Отправка в корзину
- [ ] Сценарий: Отправка аудио сообщения → Получение ответа GPT
- [ ] Сценарий: Загрузка фото → Распознавание артикулов → Добавление товаров

---

## 🚀 ОПТИМИЗАЦИЯ

### ✅ OPT-1: Производительность
- [ ] Оптимизация GraphQL запросов (избегать over-fetching)
- [ ] Кэширование offers (TTL 1 час - уже есть)
- [ ] Debounce для поиска товаров (300ms - уже есть)
- [ ] Pagination для сообщений чата (если >100 сообщений)
- [ ] Lazy loading для изображений в галерее

### ✅ OPT-2: Обработка ошибок
- [ ] Обработка ошибок API в фасаде с toast-уведомлениями
- [ ] Retry логика для критичных запросов
- [ ] Fallback для AI (если ChatGPT недоступен)
- [ ] Показ индикаторов загрузки

---

## 📚 ДОКУМЕНТАЦИЯ

### ✅ DOC-1: Пользовательская документация
- [ ] Руководство: Как работать с проценками
- [ ] Примеры: Как отправлять аудио/фото
- [ ] FAQ по AI-ассистенту
- [ ] **Файл:** `docs/user-guide-procenki.md`

### ✅ DOC-2: Техническая документация
- [ ] Архитектура системы
- [ ] Описание AI tools и промптов
- [ ] Диаграммы потоков данных
- [ ] GraphQL API документация
- [ ] **Файлы:**
  - `docs/procenki-architecture.md`
  - `docs/procenki-ai-tools.md`

### ✅ DOC-3: Code Review
- [ ] Провести code review всех изменений
- [ ] Рефакторинг дублирующегося кода
- [ ] Улучшение типизации
- [ ] Добавление JSDoc комментариев

---

## 📊 Прогресс по этапам

| Этап | Задачи | Статус | Время |
|------|--------|--------|-------|
| Backend: БД | БД-1, БД-2, БД-3, БД-4 | ⏳ | 16-20ч |
| Backend: Сервисы | SERV-1, SERV-2 | ⏳ | 12-16ч |
| Backend: AI | AI-1, AI-2, AI-3, AI-4 | ⏳ | 20-24ч |
| Backend: GraphQL | GQL-1, GQL-2, GQL-3, GQL-4, GQL-5, GQL-6 | ⏳ | 8-10ч |
| Frontend: Сервисы | FE-1, FE-2 | ⏳ | 10-12ч |
| Frontend: UI | UI-1, UI-2, UI-3, UI-4, UI-5, UI-6, UI-7 | ⏳ | 16-20ч |
| Тестирование | TEST-1, TEST-2, TEST-3, TEST-4 | ⏳ | 12-16ч |
| Оптимизация | OPT-1, OPT-2 | ⏳ | 6-8ч |
| Документация | DOC-1, DOC-2, DOC-3 | ⏳ | 8-10ч |
| **ИТОГО** | | | **112-142ч** |

---

## 🔑 Критические зависимости

1. ✅ OpenAI API ключ (ChatGPT + Whisper + Vision)
2. ✅ Настроенный `ChatGptService` (уже есть в `lib/service`)
3. ✅ Хранилище файлов (локально или S3)
4. ⚠️ Установить `graphql-upload` для загрузки файлов
5. ⚠️ MediaRecorder API (поддержка в браузере)

---

## ⚡ Быстрый старт

**Начать с:**
1. **БД-1** → Создать миграцию
2. **БД-2** → Создать Entity классы
3. **SERV-1** → Создать базовый Service
4. **GQL-4** → Создать минимальный Resolver
5. **FE-2** → Создать фасад
6. **UI-1** → Интегрировать роутинг

**После базовой структуры:**
- Добавить AI интеграцию (AI-1 → AI-4)
- Доработать UI для чата (UI-3, UI-5)

---

## 📝 Примечания

- **Важно:** Сохранять в БД только финальные сообщения (user + assistant), промежуточные tool calls не сохранять
- **Важно:** Hit создается один раз для каждого товара в проценке и не меняется
- **Важно:** Каждая проценка имеет свою уникальную корзину (basket), которая создается автоматически
- **Лимиты:** Аудио до 1 минуты, фото до 5MB
- **Безопасность:** Валидировать все файлы на стороне сервера

---

## 🎯 Следующее действие

**Начать разработку с задачи БД-1:**  
Создать миграцию для трех новых таблиц в `lib/migrations/`.

**Команда для создания миграции:**
```bash
nx run migrations:create --name=offer-request
```

Удачи! 🚀

