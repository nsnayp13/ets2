# Рефакторинг: Выделение ProductListComponent

## 🎯 Цель
Разделить монолитный `ProcenkiComponent` на модульные компоненты согласно архитектуре Smart Container + Smart/Dumb Components.

## 📐 Архитектура

```
ProcenkiComponent (Smart Container)
├── ProductListComponent (Smart Component) - управление списком товаров
├── ChatComponent (будущий) - чат с AI
└── RightPanel (будущий) - offers/корзина/изображения
```

## 🔄 Изменения

### 1. ProductListComponent (новый)

**Файлы:**
- `apps/front/src/app/shared/components/product-list/product-list.component.ts`
- `apps/front/src/app/shared/components/product-list/product-list.component.html`
- `apps/front/src/app/shared/components/product-list/product-list.component.css`

**Ответственность:**
- ✅ Отображение списка товаров
- ✅ Поиск и добавление товаров через select
- ✅ Редактирование товаров (изменение артикула, количества)
- ✅ Удаление товаров
- ✅ Синхронизация с backend через `OfferRequestFacade`
- ✅ Отображение товаров из корзины под каждым товаром

**API (Input/Output):**

```typescript
// INPUTS
@Input() offerRequestId: number; // ID проценки
@Input() basketOffers: any[];    // Товары из корзины

// OUTPUTS
@Output() productSelected: ProductSelectedEvent; // Клик по товару (для показа offers)
@Output() itemsChanged: void;                    // Изменения в списке товаров
```

**Взаимодействие с OfferRequestFacade:**
- `items()` - получение товаров из backend
- `addItem()` - добавление товара
- `updateItem()` - обновление количества
- `removeItem()` - удаление товара

**Effect для синхронизации:**
```typescript
effect(() => {
  const items = this.offerRequestFacade.items();
  if (items.length > 0) {
    this.syncItemsToLocalState(items);
  }
}, { allowSignalWrites: true });
```

---

### 2. ProcenkiComponent (упрощенный)

**Удалено из компонента:**
- ❌ Вся логика управления товарами (selectedProducts, productQuantities и т.д.)
- ❌ Методы поиска товаров (searchProducts, onSearch, initSearchForSelect)
- ❌ Методы CRUD товаров (onProductSelect, onQuantityChange, onEditProduct)
- ❌ Методы работы с корзиной товаров (getBasketItemsForProduct)

**Осталось в компоненте:**
- ✅ Управление offerRequestId (создание/загрузка проценки)
- ✅ Координация между ProductList, Chat и RightPanel
- ✅ Управление активным товаром и offers (для правой панели)
- ✅ Чат (пока не вынесен)
- ✅ Загрузка суммы корзины

**Новое API:**

```typescript
// Обработчик выбора товара из ProductList
onProductSelectedFromList(event: ProductSelectedEvent): void {
  this.activeProductIndex.set(/* из события */);
  this.loadOfferListForProduct(event.product, event.hitId);
}

// Обработчик изменений в списке товаров
onProductListItemsChanged(): void {
  this.loadBasketSum(); // Перезагружаем корзину
}
```

---

## 🔌 Интеграция в шаблоне

**Было (procenki.component.html):**
```html
<div class="flex flex-col gap-2">
  <label>Товары</label>
  <div *ngFor="let product of selectedProducts()">
    <!-- 150+ строк кода select, редактирования, корзины -->
  </div>
</div>
```

**Стало:**
```html
<ets-product-list
  [offerRequestId]="currentOfferRequestId()!"
  [basketOffers]="basketOffers()"
  (productSelected)="onProductSelectedFromList($event)"
  (itemsChanged)="onProductListItemsChanged()"
/>
```

---

## ✅ Преимущества

1. **Разделение ответственности (SoC)**
   - ProductListComponent: только управление товарами
   - ProcenkiComponent: только координация компонентов

2. **Переиспользование**
   - ProductListComponent можно использовать в других местах

3. **Тестирование**
   - Проще писать unit-тесты для изолированного компонента

4. **Поддержка**
   - Легче находить и исправлять баги
   - Меньше строк кода в одном файле

5. **Читаемость**
   - Понятная архитектура
   - Четкий контракт взаимодействия (Input/Output)

---

## 🔄 Поток данных

### Добавление товара:
```
User → ProductList.onProductSelect()
     → OfferRequestFacade.addItem()
     → Backend API
     → OfferRequestFacade.items() обновляется
     → ProductList (effect) синхронизирует локальное состояние
     → ProductList.productSelected emit
     → ProcenkiComponent.onProductSelectedFromList()
     → Загрузка offers для правой панели
```

### Изменение количества:
```
User → ProductList.onQuantityChange()
     → OfferRequestFacade.updateItem()
     → Backend API
     → ProductList.itemsChanged emit
     → ProcenkiComponent.onProductListItemsChanged()
     → Перезагрузка корзины
```

### Добавление через AI:
```
User → ProcenkiComponent.onSendMessage()
     → AI обрабатывает и добавляет товары
     → OfferRequestFacade.loadOfferRequest() (перезагрузка)
     → OfferRequestFacade.items() обновляется
     → ProductList (effect) синхронизирует локальное состояние
     → Список товаров обновляется автоматически
```

---

## 🚀 Следующие шаги

1. **ChatComponent** - выделить чат в отдельный компонент
2. **RightPanelComponent** - правая панель с 3 режимами
3. **BasketViewComponent** - компонент корзины
4. **ImagesGalleryComponent** - галерея изображений

Цель: **ProcenkiComponent** становится легким контейнером-координатором (~200 строк кода).

