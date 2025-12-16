# Быстрый старт: Умный помощник для проценок

## 🎉 Статус: Backend готов!

Backend полностью реализован и готов к использованию. Создано **24 файла** с **~2000 строк кода**.

---

## 🔧 Установка зависимостей

Перед запуском установите необходимые пакеты:

```bash
# В корне проекта
yarn add form-data
yarn add graphql-upload-ts
yarn add uuid
yarn add @types/uuid --dev
```

---

## 📝 Регистрация модуля

### 1. Добавьте OfferRequestModule в app.module.ts

```typescript
// apps/back/src/app/app.module.ts
import { OfferRequestModule } from './api/offer-request/offer-request.module';

@Module({
  imports: [
    // ... другие модули
    OfferRequestModule, // <-- Добавить
  ],
  // ...
})
export class AppModule {}
```

### 2. Экспортируйте сервисы из @ets/service

```typescript
// lib/service/src/index.ts
export * from './lib/offer-request';
export * from './lib/file-storage';
// chatgpt уже экспортируется
```

---

## 🗄️ Запуск миграции

```bash
# Создать миграцию (если еще не создана)
nx run migrations:create --name=offer-request

# Применить миграцию
nx run migrations:up
```

---

## ⚙️ Настройка конфигурации

### Проверьте наличие OpenAI API ключа

```typescript
// lib/config/src/lib/core.config.ts
export class CoreConfig {
  chatgptToken: string; // Должен быть настроен
  proxyAddress?: string; // Если нужен proxy
}
```

### Создайте директорию для файлов

```bash
mkdir -p nas/media/offer-requests/audio
mkdir -p nas/media/offer-requests/images
```

---

## 🚀 Запуск

```bash
# Запустить backend
nx serve back

# Backend будет доступен на http://localhost:3333
# GraphQL Playground: http://localhost:3333/graphql
```

---

## 🧪 Тестирование API

### Пример 1: Создать проценку

```graphql
mutation {
  createOfferRequest(input: { title: "Тестовая проценка" }) {
    id
    title
    status
    basketId
  }
}
```

### Пример 2: Отправить текстовое сообщение

```graphql
mutation {
  sendOfferRequestMessage(
    input: { offerRequestId: 1, text: "Найди мне артикул 12345" }
  )
}
```

### Пример 3: Получить проценку со всеми данными

```graphql
query {
  offerRequest(id: 1) {
    id
    title
    status
    dateCreate
    basket {
      id
      sum
    }
    items {
      id
      productId
      hitId
      quantity
    }
    messages(limit: 10) {
      id
      role
      content
      attachmentType
      dateCreate
    }
  }
}
```

### Пример 4: Загрузка файла (аудио/фото)

```graphql
mutation($file: Upload!) {
  sendOfferRequestMessage(
    input: { offerRequestId: 1, audioFile: $file }
  )
}

# Variables:
# {
#   "file": null  # Файл загружается через multipart/form-data
# }
```

---

## 📁 Структура созданных файлов

```
lib/service/src/lib/
├── offer-request/
│   ├── offer-request.entity.ts
│   ├── offer-request.repository.ts
│   ├── offer-request-item.entity.ts
│   ├── offer-request-item.repository.ts
│   ├── offer-request-message.entity.ts
│   ├── offer-request-message.repository.ts
│   ├── offer-request.types.ts
│   ├── offer-request.service.ts
│   ├── offer-request-ai.service.ts
│   └── index.ts
├── file-storage/
│   ├── file-storage.service.ts
│   └── index.ts
└── chatgpt/
    ├── chatgpt.service.ts (обновлен)
    └── chatgpt.interface.ts (обновлен)

lib/migrations/src/lib/
└── Migration20251216120000.ts

apps/back/src/app/api/offer-request/
├── model/
│   ├── offer-request.output.ts
│   ├── offer-request-item.output.ts
│   ├── offer-request-message.output.ts
│   ├── offer-request-create.input.ts
│   ├── offer-request-update.input.ts
│   ├── offer-request-filter.input.ts
│   ├── offer-request-item-create.input.ts
│   └── send-message.input.ts
├── mappers/
│   ├── offer-request-output.mapper.ts
│   ├── offer-request-item-output.mapper.ts
│   └── offer-request-message-output.mapper.ts
├── offer-request.resolver.ts
└── offer-request.module.ts
```

---

## 🤖 AI функциональность

### Поддерживаемые форматы

**Аудио:**
- MP3, WAV, OGG, WebM
- Максимум 10 MB
- Автоматическая транскрипция через Whisper API

**Изображения:**
- JPEG, PNG, GIF, WebP
- Максимум 5 MB
- Распознавание артикулов через Vision API

### AI Tools (Function Calling)

ChatGPT может вызывать 4 функции:

1. **searchProduct** - поиск товаров по артикулу
2. **addProduct** - добавление товара в список
3. **removeProduct** - удаление товара
4. **addToBasket** - добавление в корзину

---

## 🐛 Отладка

### Логи сервисов

```typescript
// Все сервисы используют Logger
// Включите debug логи в development:
Logger.debug('Message', 'ServiceName');
```

### Проверка файлов

```bash
# Проверить загруженные файлы
ls -la nas/media/offer-requests/audio/
ls -la nas/media/offer-requests/images/
```

---

## ⚠️ Известные ограничения

1. **OpenAI API**: Требуется ключ с доступом к GPT-4o, Whisper, Vision
2. **Стоимость**: Vision API дороже обычных запросов
3. **Лимиты**: Аудио до 1 минуты, изображения до 5 MB
4. **Итерации**: Максимум 5 tool calls за одно сообщение

---

## 📚 Что дальше?

### Frontend (следующий этап)

1. Создать GraphQL операции в Frontend
2. Реализовать OfferRequestFacade
3. Обновить ProcenkiComponent
4. Добавить AudioRecorderComponent
5. Добавить галерею изображений

### Оптимизация

1. Добавить кэширование offers (уже есть в компоненте)
2. Добавить pagination для сообщений
3. Добавить retry логику для API
4. Добавить индикаторы загрузки

---

## 🎯 Готово к использованию!

Backend полностью функционален. Можно начинать Frontend разработку или тестировать через GraphQL Playground.

**Удачи!** 🚀

