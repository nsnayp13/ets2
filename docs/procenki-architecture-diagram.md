# Архитектура компонента "Проценки"

## 📐 Диаграмма компонентов

```
┌─────────────────────────────────────────────────────────────────────┐
│                        ProcenkiComponent                             │
│                      (Smart Container)                               │
│  - Координирует взаимодействие между компонентами                   │
│  - Управляет offerRequestId                                          │
│  - Загружает корзину                                                 │
└──────┬───────────────────────┬─────────────────────┬────────────────┘
       │                       │                     │
       ▼                       ▼                     ▼
┌──────────────────┐  ┌─────────────────┐  ┌──────────────────────┐
│ ProductList      │  │ Chat            │  │ RightPanel           │
│ Component        │  │ (текущий код)   │  │ (текущий код)        │
│ (Smart)          │  │                 │  │                      │
│                  │  │ - Чат с AI      │  │ - Offers             │
│ - Список товаров │  │ - Аудио/фото    │  │ - Корзина            │
│ - Поиск          │  │ - История       │  │ - Изображения        │
│ - CRUD товаров   │  │                 │  │                      │
└──────────────────┘  └─────────────────┘  └──────────────────────┘
       │
       ▼
┌──────────────────────────────────────────────────────────────┐
│                   OfferRequestFacade                          │
│                   (State Management)                          │
│  - currentOfferRequest: Signal<OfferRequestOutput | null>    │
│  - items: Signal<OfferRequestItemOutput[]>                   │
│  - messages: Signal<OfferRequestMessageOutput[]>             │
│  - Методы: create, load, addItem, updateItem, removeItem    │
└───────────────────────────┬──────────────────────────────────┘
                            │
                            ▼
                    ┌──────────────┐
                    │  GraphQL API │
                    │   (Backend)  │
                    └──────────────┘
```

---

## 🔄 Поток данных

### 1. Добавление товара вручную

```
User (ввод артикула)
  ↓
ProductListComponent.onProductSelect()
  ↓
OfferRequestFacade.addItem()
  ↓
GraphQL Mutation: addOfferRequestItem
  ↓
Backend: OfferRequestService.addItem()
  ↓
GraphQL Response: OfferRequestItemOutput
  ↓
OfferRequestFacade.items() обновляется
  ↓
ProductListComponent (effect) синхронизирует UI
  ↓
ProductListComponent.productSelected emit
  ↓
ProcenkiComponent.onProductSelectedFromList()
  ↓
Загрузка offers → RightPanel
```

### 2. Добавление товара через AI

```
User (отправка сообщения в чат)
  ↓
ProcenkiComponent.onSendMessage()
  ↓
OfferRequestFacade.sendMessage()
  ↓
GraphQL Mutation: sendOfferRequestMessage
  ↓
Backend: OfferRequestAIService.processUserMessage()
  ├─ Анализ через ChatGPT
  ├─ Распознавание аудио/фото
  ├─ Tool calls: addProduct
  └─ Добавление товаров через OfferRequestService
  ↓
GraphQL: перезагрузка offerRequest
  ↓
OfferRequestFacade.items() обновляется
  ↓
ProductListComponent (effect) синхронизирует UI
  ↓
Товары появляются автоматически
```

### 3. Изменение количества

```
User (изменение в input)
  ↓
ProductListComponent.onQuantityChange()
  ↓
OfferRequestFacade.updateItem()
  ↓
GraphQL Mutation: updateOfferRequestItem
  ↓
Backend: OfferRequestService.updateItem()
  ↓
ProductListComponent.itemsChanged emit
  ↓
ProcenkiComponent.onProductListItemsChanged()
  ↓
ProcenkiComponent.loadBasketSum()
  ↓
Обновление суммы корзины
```

---

## 📦 Структура файлов

```
apps/front/src/app/
├── pages/admin/procenki/
│   ├── procenki.component.ts           # Smart Container (400-500 строк)
│   ├── procenki.component.html         # Шаблон с 3 панелями
│   ├── procenki.component.css          # Стили
│   └── graphql/
│       ├── offer-request.queries.ts    # GraphQL запросы
│       ├── offer-request.mutations.ts  # GraphQL мутации
│       └── offer-request.fragments.ts  # GraphQL фрагменты
│
└── shared/
    ├── components/
    │   ├── product-list/
    │   │   ├── product-list.component.ts    # Smart Component (600 строк)
    │   │   ├── product-list.component.html  # Шаблон списка товаров
    │   │   └── product-list.component.css   # Стили
    │   ├── audio-recorder/
    │   │   └── ...                          # Компонент записи аудио
    │   └── offers-list/
    │       └── ...                          # Компонент списка предложений
    │
    └── facades/
        └── offer-request.facade.ts          # State Management (300 строк)
```

---

## 🎯 Ответственность компонентов

### ProcenkiComponent (Smart Container)
- ✅ Создание/загрузка проценки
- ✅ Координация между ProductList, Chat, RightPanel
- ✅ Управление URL (роутинг с id)
- ✅ Загрузка корзины и суммы
- ✅ Отправка сообщений в чат (пока не вынесено)
- ✅ Управление активным товаром и offers

### ProductListComponent (Smart Component)
- ✅ Отображение списка товаров
- ✅ Поиск товаров (debounce, productSearch)
- ✅ Добавление товаров (выбор в select)
- ✅ Редактирование товаров (изменение артикула)
- ✅ Обновление количества
- ✅ Удаление товаров
- ✅ Синхронизация с backend (через facade)
- ✅ Отображение товаров из корзины

### OfferRequestFacade (State Management)
- ✅ Управление состоянием проценки (signals)
- ✅ CRUD операции (create, load, update, delete)
- ✅ Управление товарами (addItem, updateItem, removeItem)
- ✅ Отправка сообщений (sendMessage)
- ✅ Кэширование данных
- ✅ Обработка ошибок

---

## 📊 Контракты взаимодействия

### ProductListComponent API

**Inputs:**
```typescript
@Input() offerRequestId: number;        // Обязательно
@Input() basketOffers: OfferCalculated[]; // Опционально
```

**Outputs:**
```typescript
@Output() productSelected: ProductSelectedEvent;
// Событие клика по товару для отображения offers
// Структура: { product, itemId, hitId, quantity }

@Output() itemsChanged: void;
// Событие любого изменения списка товаров
// Родитель может перезагрузить корзину
```

### ProductSelectedEvent
```typescript
interface ProductSelectedEvent {
  product: ProductOutputExtended;  // Полные данные товара
  itemId: number;                  // ID item в backend
  hitId: number;                   // hitId для offers
  quantity: number;                // Количество
}
```

---

## 🔐 Правила взаимодействия

### 1. ProductList → Parent (ProcenkiComponent)
- **Только через Output события** (`productSelected`, `itemsChanged`)
- ❌ НЕ должен напрямую менять состояние родителя
- ✅ Родитель решает, что делать с событиями

### 2. ProductList → OfferRequestFacade
- **Прямой доступ** для CRUD операций
- ✅ `addItem()`, `updateItem()`, `removeItem()`
- ✅ Чтение: `items()` signal

### 3. Parent → ProductList
- **Только через Input** (`offerRequestId`, `basketOffers`)
- ❌ НЕ должен вызывать методы ProductList напрямую
- ✅ Данные передаются через bindings

### 4. Синхронизация с Backend
- **ProductList effect** отслеживает `facade.items()`
- При изменении автоматически синхронизирует локальное состояние
- Работает для:
  - Загрузки существующей проценки
  - Добавления товаров через AI
  - Любых изменений с других источников

---

## ⚡ Преимущества архитектуры

1. **Модульность**
   - Каждый компонент имеет четкую ответственность
   - Легко заменить или переиспользовать

2. **Тестируемость**
   - ProductList можно тестировать изолированно
   - Моки для OfferRequestFacade

3. **Масштабируемость**
   - Легко добавлять новые фичи
   - Четкие границы между компонентами

4. **Читаемость**
   - Меньше строк кода в каждом файле
   - Понятные контракты (Input/Output)

5. **Поддерживаемость**
   - Легко найти код ответственный за функцию
   - Изменения локализованы

---

## 🚀 Будущие улучшения

### Этап 1 (текущий) ✅
- ✅ ProductListComponent выделен
- ✅ Синхронизация с backend
- ✅ События для координации

### Этап 2 (следующий)
- ⏳ ChatComponent - выделить чат
- ⏳ RightPanelComponent - 3 режима (offers/корзина/изображения)
- ⏳ BasketViewComponent - компонент корзины
- ⏳ ImagesGalleryComponent - галерея изображений

### Этап 3 (будущее)
- ⏳ WebSocket для real-time обновлений
- ⏳ Collaborative editing (кто сейчас редактирует)
- ⏳ Undo/Redo для операций
- ⏳ Optimistic UI updates

---

## 📚 Связанные документы

- `procenki-development-plan.md` - Полный план разработки
- `product-list-refactoring.md` - Детали рефакторинга
- `procenki-component-refactoring-steps.md` - Шаги миграции

