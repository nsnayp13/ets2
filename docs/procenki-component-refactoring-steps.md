# Шаги рефакторинга ProcenkiComponent

## ✅ Что уже сделано

1. ✅ Создан `ProductListComponent` с полной логикой управления товарами
2. ✅ Добавлен `@ResolveField` для загрузки product в items
3. ✅ Добавлены мутации для синхронизации с backend

## 📝 Что нужно сделать

### 1. Добавить импорт ProductListComponent в ProcenkiComponent

```typescript
// apps/front/src/app/pages/admin/procenki/procenki.component.ts

import { ProductListComponent, ProductSelectedEvent } from '../../../shared/components/product-list/product-list.component';

@Component({
  // ...
  imports: [
    // ... существующие импорты
    ProductListComponent, // Добавить
  ],
})
```

### 2. Удалить сигналы управления товарами

**Удалить:**
```typescript
// ❌ Удалить эти сигналы - они теперь в ProductListComponent
selectedProducts = signal<Array<ProductOutputExtended | null>>([null]);
productQuantities = signal<Map<number, number>>(new Map([[0, 1]]));
productsForSelects = signal<Map<number, ProductOutputExtended[]>>(new Map());
loadingForSelects = signal<Map<number, boolean>>(new Map());
searchQueries = signal<Map<number, string>>(new Map());
productHitIds = signal<Map<number, number>>(new Map());
productItemIds = signal<Map<number, number>>(new Map());
isEditingMode = signal<Map<number, boolean>>(new Map());
basketItemsExpanded = signal<Map<number, boolean>>(new Map());

// ❌ Удалить эти методы
initSearchForSelect(index: number): void
searchProducts(query: string, index: number): Promise
onSearch(event, index: number): void
onProductSelectByHitId(hitId, index): void
onProductSelect(product, index): Promise<void>
onQuantityChange(quantity, index): Promise<void>
onEditProduct(index): void
onProductRowClick(index): void
getProductsForSelect(index): ProductOutputExtended[]
getEditingProductHitIdForSelect(index): number | null
isProductInEditingMode(index): boolean
isLoadingForSelect(index): boolean
getSearchQueryForSelect(index): string
getQuantityForSelect(index): number
getProductLabel(product): string
getProductStockType(product): StockType
getBasketItemsForProduct(index): any[]
toggleBasketItemsAccordion(index): void
isBasketItemsExpanded(index): boolean
syncItemsToLocalState(items): void
loadProductDetailsForItems(items): Promise<void>
```

### 3. Добавить обработчики событий от ProductListComponent

```typescript
// apps/front/src/app/pages/admin/procenki/procenki.component.ts

/**
 * Обработчик выбора товара из ProductList
 */
onProductSelectedFromList(event: ProductSelectedEvent): void {
  console.log('Товар выбран для просмотра offers:', event);
  
  // Устанавливаем активный товар для отображения offers
  this.activeProductIndex.set(event.itemId); // Используем itemId как индекс
  
  // Загружаем offers для этого товара
  this.loadOfferListForProductByEvent(event);
}

/**
 * Загрузка offers для товара по событию ProductSelected
 */
private loadOfferListForProductByEvent(event: ProductSelectedEvent): void {
  this.loadingOffers.set(true);

  const productId = String(event.product.id);
  const hitIdStr = String(event.hitId);
  const basketIdStr = String(PROCENKI_BASKET_ID);

  this.offersService
    .getOffers(productId, hitIdStr, basketIdStr)
    .pipe(takeUntil(this.destroy$))
    .subscribe({
      next: offers => {
        this.offers.set(offers || []);
        this.loadingOffers.set(false);
      },
      error: error => {
        console.error('Ошибка загрузки offers:', error);
        this.messageService.add({
          severity: 'error',
          summary: 'Ошибка',
          detail: 'Не удалось загрузить предложения',
        });
        this.offers.set([]);
        this.loadingOffers.set(false);
      },
    });
}

/**
 * Обработчик изменений в списке товаров
 */
onProductListItemsChanged(): void {
  console.log('Список товаров изменен');
  
  // Перезагружаем корзину проценки
  this.loadBasketSum();
}
```

### 4. Упростить computed сигналы

**Было:**
```typescript
activeProductId = computed(() => {
  const index = this.activeProductIndex();
  if (index === null) return null;
  const product = this.selectedProducts()[index];
  return product?.id ?? null;
});

activeHitId = computed(() => {
  const index = this.activeProductIndex();
  if (index === null) return null;
  return this.productHitIds().get(index) ?? null;
});
```

**Стало (упростить или удалить):**
```typescript
// Эти computed больше не нужны, так как данные приходят из события
// Можно хранить выбранный товар напрямую
activeProduct = signal<ProductSelectedEvent | null>(null);

// И обновлять в обработчике:
onProductSelectedFromList(event: ProductSelectedEvent): void {
  this.activeProduct.set(event);
  // ...
}
```

### 5. Обновить loadExistingOfferRequest

**Упростить метод:**
```typescript
async loadExistingOfferRequest(id: number): Promise<void> {
  try {
    await this.offerRequestFacade.loadOfferRequest(id);
    this.currentOfferRequestId.set(id);
    
    // ProductListComponent автоматически синхронизируется через effect
    // Ничего не нужно делать - товары отобразятся автоматически!
    
    const items = this.offerRequestFacade.items();
    this.messageService.add({
      severity: 'success',
      summary: 'Проценка загружена',
      detail: `Загружено товаров: ${items.length}`,
    });
  } catch (error: any) {
    this.messageService.add({
      severity: 'error',
      summary: 'Ошибка',
      detail: error.message || 'Не удалось загрузить проценку',
    });
  }
}
```

### 6. Обновить onSendMessage

```typescript
async onSendMessage(): Promise<void> {
  const offerRequestId = this.currentOfferRequestId();
  
  if (!offerRequestId) {
    this.messageService.add({
      severity: 'error',
      summary: 'Ошибка',
      detail: 'Проценка не создана',
    });
    return;
  }
  
  if (!this.messageText.trim() && this.attachedFiles.length === 0) {
    this.messageService.add({
      severity: 'warn',
      summary: 'Предупреждение',
      detail: 'Введите сообщение или прикрепите файл',
    });
    return;
  }

  try {
    const file = this.attachedFiles.length > 0 ? this.attachedFiles[0] : undefined;
    
    await this.offerRequestFacade.sendMessage(
      offerRequestId,
      this.messageText.trim() || undefined,
      file
    );

    this.messageText = '';
    this.attachedFiles = [];

    // ProductListComponent автоматически синхронизируется
    // Товары могли быть добавлены через AI - они появятся автоматически!
    
    // Обновляем offers для активного товара (если он выбран)
    const activeProduct = this.activeProduct();
    if (activeProduct) {
      this.loadOfferListForProductByEvent(activeProduct);
    }
    
    this.messageService.add({
      severity: 'success',
      summary: 'Сообщение отправлено',
      detail: 'AI обработал ваш запрос',
    });
  } catch (error: any) {
    this.messageService.add({
      severity: 'error',
      summary: 'Ошибка',
      detail: error.message || 'Не удалось отправить сообщение',
    });
  }
}
```

### 7. Обновить HTML шаблон

**Найти секцию с товарами (строки 16-170+) и заменить на:**

```html
<!-- Верхняя панель - Товары -->
<ng-template #panel>
  <div class="h-full w-full p-4 overflow-auto">
    <ets-product-list
      *ngIf="currentOfferRequestId()"
      [offerRequestId]="currentOfferRequestId()!"
      [basketOffers]="basketOffers()"
      (productSelected)="onProductSelectedFromList($event)"
      (itemsChanged)="onProductListItemsChanged()"
    />
  </div>
</ng-template>
```

### 8. Удалить эффект с BasketFacade (если есть)

Теперь `onProductListItemsChanged()` вызывает `loadBasketSum()`, поэтому effect не нужен:

```typescript
// ❌ Удалить этот effect (если есть)
constructor() {
  effect(() => {
    this.basketFacade.basketUpdated();
    this.loadBasketSum();
  });
}
```

---

## 📊 Результат

**Было:**
- `procenki.component.ts` - ~1100 строк
- Смешанная ответственность
- Сложно тестировать

**Стало:**
- `procenki.component.ts` - ~400-500 строк (координация)
- `product-list.component.ts` - ~600 строк (управление товарами)
- Четкое разделение ответственности
- Легко тестировать каждый компонент

---

## 🧪 Тестирование

После рефакторинга проверьте:

1. ✅ Добавление товара вручную
2. ✅ Изменение количества товара
3. ✅ Редактирование товара (изменение артикула)
4. ✅ Удаление товара (очистка select)
5. ✅ Клик по товару → отображение offers
6. ✅ Загрузка существующей проценки
7. ✅ Добавление товара через AI (чат)
8. ✅ Отображение товаров из корзины под каждым товаром

---

## 💡 Дополнительные улучшения (опционально)

1. **Выделить ChatComponent**
2. **Выделить RightPanelComponent**  
3. **Добавить loading состояния**
4. **Добавить error handling**

