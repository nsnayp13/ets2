import {
	ChangeDetectionStrategy,
	Component,
	computed,
	effect,
	inject,
	input,
	OnDestroy,
	OnInit,
	output,
	signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Select } from 'primeng/select';
import { ButtonModule } from 'primeng/button';
import { Accordion, AccordionPanel, AccordionHeader, AccordionContent } from 'primeng/accordion';
import { MessageService } from 'primeng/api';
import { Subject, debounceTime, distinctUntilChanged, switchMap, takeUntil, map } from 'rxjs';
import { ProductOutput, StockType } from '@common/back-gql/graphql';
import { OffersService } from '../../../pages/site/offers-page/services/offers.service';
import { OfferRequestFacade, OfferRequestItemOutput } from '../../facades/offer-request.facade';
import { CircleStatusComponent } from '@ui/components/circle-status/circle-status.component';
import { LoggerService } from '../../../core/services/logger.service';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

/**
 * Расширенный ProductOutput с дополнительными полями из productSearch
 */
interface ProductOutputExtended extends ProductOutput {
	_hitId?: number;
	_stockType?: number | null;
}

/**
 * Событие выбора товара для просмотра offers
 */
export interface ProductSelectedEvent {
	product: ProductOutputExtended;
	itemId: number;
	hitId: number;
	quantity: number;
}

/**
 * Компонент управления списком товаров для проценки
 *
 * @description
 * Отвечает за:
 * - Отображение списка товаров
 * - Поиск и добавление новых товаров
 * - Редактирование товаров (изменение артикула, количества)
 * - Удаление товаров
 * - Синхронизацию с бекендом через OfferRequestFacade
 * - Уведомление родителя о выборе товара (для отображения offers)
 */
@Component({
	selector: 'ets-product-list',
	standalone: true,
	imports: [
		CommonModule,
		FormsModule,
		Select,
		ButtonModule,
		Accordion,
		AccordionPanel,
		AccordionHeader,
		AccordionContent,
		CircleStatusComponent,
	],
	templateUrl: './product-list.component.html',
	styleUrl: './product-list.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductListComponent implements OnInit, OnDestroy {
	private offersService = inject(OffersService);
	private messageService = inject(MessageService);
	private offerRequestFacade = inject(OfferRequestFacade);
	private logger = inject(LoggerService);

	// ============================================
	// INPUTS
	// ============================================

	/**
	 * ID текущей проценки (обязательно)
	 */
	offerRequestId = input.required<number>();

	/**
	 * Товары из корзины проценки (для отображения добавленных в корзину)
	 */
	basketOffers = input<Any[]>([]);

	// ============================================
	// OUTPUTS
	// ============================================

	/**
	 * Событие выбора товара для просмотра offers
	 */
	productSelected = output<ProductSelectedEvent>();

	/**
	 * Событие изменения списка товаров (добавление/удаление/изменение)
	 */
	itemsChanged = output<void>();

	// ============================================
	// SIGNALS - Internal State
	// ============================================

	/**
	 * Товары из backend (через facade)
	 */
	items = computed(() => this.offerRequestFacade.items());

	/**
	 * Локальное представление товаров для UI
	 * Преобразуем items в ProductOutputExtended для работы с select
	 */
	selectedProducts = signal<Array<ProductOutputExtended | null>>([null]);

	/**
	 * Количество для каждого товара (по индексу)
	 */
	productQuantities = signal<Map<number, number>>(new Map([[0, 1]]));

	/**
	 * Опции для каждого select (результаты поиска)
	 */
	productsForSelects = signal<Map<number, ProductOutputExtended[]>>(new Map());

	/**
	 * Состояние загрузки для каждого select
	 */
	loadingForSelects = signal<Map<number, boolean>>(new Map());

	/**
	 * Поисковые запросы для каждого select
	 */
	searchQueries = signal<Map<number, string>>(new Map());

	/**
	 * HitId для каждого товара (по индексу)
	 */
	productHitIds = signal<Map<number, number>>(new Map());

	/**
	 * ID items из backend (по индексу) для синхронизации
	 */
	productItemIds = signal<Map<number, number>>(new Map());

	/**
	 * Режим редактирования для каждого товара (по индексу)
	 * true - режим редактирования (select), false - режим просмотра (строка)
	 */
	isEditingMode = signal<Map<number, boolean>>(new Map());

	/**
	 * Состояние аккордиона с товарами из корзины (по индексу)
	 */
	basketItemsExpanded = signal<Map<number, boolean>>(new Map());

	// ============================================
	// PRIVATE
	// ============================================

	private searchSubjects = new Map<number, Subject<string>>();
	private destroy$ = new Subject<void>();

	// ============================================
	// LIFECYCLE
	// ============================================

	constructor() {
		// При изменении items из backend синхронизируем с локальным состоянием
		// ВАЖНО: Вызываем syncItemsToLocalState даже когда список пустой,
		// чтобы корректно обрабатывать удаление последнего товара
		effect(
			() => {
				const items = this.items();
				this.syncItemsToLocalState(items);
			},
			{ allowSignalWrites: true },
		);
	}

	ngOnInit(): void {
		// Инициализируем первый пустой select
		this.initSearchForSelect(0);
		const currentEditingMode = new Map(this.isEditingMode());
		currentEditingMode.set(0, true);
		this.isEditingMode.set(currentEditingMode);
	}

	ngOnDestroy(): void {
		this.destroy$.next();
		this.destroy$.complete();
		this.searchSubjects.forEach(subject => subject.complete());
		this.searchSubjects.clear();
	}

	// ============================================
	// PUBLIC METHODS
	// ============================================

	/**
	 * Обработчик выбора товара в select по hitId
	 */
	onProductSelectByHitId(hitId: number | string | null, index: number): void {
		if (!hitId) {
			this.onProductSelect(null, index);
			return;
		}

		const products = this.getProductsForSelect(index);
		const product = products.find(p => p._hitId && String(p._hitId) === String(hitId));

		if (product) {
			this.onProductSelect(product, index);
		} else {
			this.onProductSelect(null, index);
		}
	}

	/**
	 * Обработчик выбора товара в select
	 */
	async onProductSelect(product: ProductOutputExtended | null, index: number): Promise<void> {
		const currentProducts = [...this.selectedProducts()];
		const previousProduct = currentProducts[index];
		const wasLastSelect = index === currentProducts.length - 1;
		const wasProductSelected = product !== null;
		const previousItemId = this.productItemIds().get(index);

		// Определяем тип операции
		const isClearing = !product && previousProduct;
		const isChanging =
			product && previousProduct && String(product.id) !== String(previousProduct.id);
		const _isAdding = product && !previousProduct;

		// Удаляем старый товар с бекенда при очистке или изменении артикула
		if ((isClearing || isChanging) && previousItemId) {
			try {
				await this.offerRequestFacade.removeItem(previousItemId);

				const currentItemIds = new Map(this.productItemIds());
				currentItemIds.delete(index);
				this.productItemIds.set(currentItemIds);

				this.itemsChanged.emit();
			} catch {
				this.messageService.add({
					severity: 'error',
					summary: 'Ошибка',
					detail: 'Не удалось удалить товар',
				});
				return;
			}
		}

		// Сохраняем hitId
		if (product && product._hitId) {
			const currentHitIds = new Map(this.productHitIds());
			currentHitIds.set(index, product._hitId);
			this.productHitIds.set(currentHitIds);
		} else {
			const currentHitIds = new Map(this.productHitIds());
			currentHitIds.delete(index);
			this.productHitIds.set(currentHitIds);
		}

		// Используем товар из списка опций для правильного сравнения в PrimeNG Select
		let productToSave: ProductOutputExtended | null = null;
		if (product) {
			const products = this.getProductsForSelect(index);
			const foundProduct = products.find(p => String(p.id) === String(product.id));

			if (foundProduct) {
				productToSave = foundProduct;
			} else {
				productToSave = product;
				const currentProductsForSelects = new Map(this.productsForSelects());
				const existingProducts = currentProductsForSelects.get(index) || [];
				currentProductsForSelects.set(index, [...existingProducts, productToSave]);
				this.productsForSelects.set(currentProductsForSelects);
			}
		}

		// Обновляем выбранный товар
		currentProducts[index] = productToSave;
		this.selectedProducts.set(currentProducts);

		// Переключаемся в режим просмотра
		const currentEditingMode = new Map(this.isEditingMode());
		currentEditingMode.set(index, false);
		this.isEditingMode.set(currentEditingMode);

		// Если выбран товар и это был последний select, добавляем новый пустой select
		if (wasProductSelected && wasLastSelect) {
			const newIndex = currentProducts.length;
			this.selectedProducts.update(products => [...products, null]);

			const currentQuantities = new Map(this.productQuantities());
			currentQuantities.set(newIndex, 1);
			this.productQuantities.set(currentQuantities);

			const currentEditingMode = new Map(this.isEditingMode());
			currentEditingMode.set(newIndex, true);
			this.isEditingMode.set(currentEditingMode);

			this.initSearchForSelect(newIndex);
		}

		// Сохраняем товар в backend
		if (productToSave && productToSave._hitId) {
			try {
				const quantity = this.getQuantityForSelect(index);
				await this.offerRequestFacade.addItem(
					this.offerRequestId(),
					Number(productToSave.id),
					Number(productToSave._hitId),
					quantity,
					index,
				);

				// Сохраняем itemId
				const items = this.offerRequestFacade.items();
				const addedItem = items.find(
					item =>
						item.productId === Number(productToSave.id) &&
						item.hitId === productToSave._hitId &&
						item.order === index,
				);

				if (addedItem) {
					const currentItemIds = new Map(this.productItemIds());
					currentItemIds.set(index, addedItem.id);
					this.productItemIds.set(currentItemIds);
				}

				this.itemsChanged.emit();

				// Уведомляем родителя о выборе товара для отображения offers
				if (addedItem) {
					this.productSelected.emit({
						product: productToSave,
						itemId: addedItem.id,
						hitId: productToSave._hitId,
						quantity,
					});
				}
			} catch {
				this.messageService.add({
					severity: 'error',
					summary: 'Ошибка',
					detail: 'Не удалось сохранить товар',
				});
			}
		}
	}

	/**
	 * Обработчик изменения количества
	 */
	async onQuantityChange(quantity: number, index: number): Promise<void> {
		const newQuantity = quantity || 1;
		const currentQuantities = new Map(this.productQuantities());
		currentQuantities.set(index, newQuantity);
		this.productQuantities.set(currentQuantities);

		// Синхронизируем с бекендом
		const itemId = this.productItemIds().get(index);
		if (itemId) {
			try {
				await this.offerRequestFacade.updateItem(itemId, { quantity: newQuantity });
				this.itemsChanged.emit();
			} catch {
				this.messageService.add({
					severity: 'error',
					summary: 'Ошибка',
					detail: 'Не удалось обновить количество',
				});
			}
		}
	}

	/**
	 * Переключение в режим редактирования товара
	 */
	onEditProduct(index: number): void {
		const currentProducts = [...this.selectedProducts()];
		const productToEdit = currentProducts[index];

		// Добавляем товар в список опций для select
		if (productToEdit) {
			const currentProductsForSelects = new Map(this.productsForSelects());
			const existingProducts = currentProductsForSelects.get(index) || [];
			const productExists = existingProducts.some(
				p => String(p.id) === String(productToEdit.id),
			);
			if (!productExists) {
				currentProductsForSelects.set(index, [...existingProducts, productToEdit]);
				this.productsForSelects.set(currentProductsForSelects);
			}
		}

		// Переключаемся в режим редактирования
		const currentEditingMode = new Map(this.isEditingMode());
		currentEditingMode.set(index, true);
		this.isEditingMode.set(currentEditingMode);
	}

	/**
	 * Обработчик клика на строку товара (для просмотра offers)
	 */
	onProductRowClick(index: number): void {
		this.logger.info('[ProductList] onProductRowClick called, index:', index);
		const product = this.selectedProducts()[index];
		if (!product) {
			this.logger.info('[ProductList] No product at index:', index);
			return;
		}

		const hitId = this.productHitIds().get(index);
		const itemId = this.productItemIds().get(index);
		const quantity = this.getQuantityForSelect(index);

		this.logger.info('[ProductList] Product data:', {
			productId: product.id,
			hitId,
			itemId,
			quantity,
		});

		if (!hitId || !itemId) {
			this.logger.warn('[ProductList] Missing hitId or itemId:', { hitId, itemId });
			this.messageService.add({
				severity: 'warn',
				summary: 'Предупреждение',
				detail: 'Данные товара не загружены',
			});
			return;
		}

		// Уведомляем родителя о выборе товара
		this.logger.info('[ProductList] Emitting productSelected event');
		this.productSelected.emit({
			product,
			itemId,
			hitId,
			quantity,
		});
	}

	/**
	 * Обработчик поиска в select
	 */
	onSearch(event: { filter?: string }, index: number): void {
		const query = event.filter || '';
		const currentQueries = new Map(this.searchQueries());
		currentQueries.set(index, query);
		this.searchQueries.set(currentQueries);

		const searchSubject = this.searchSubjects.get(index);
		if (searchSubject) {
			searchSubject.next(query);
		}
	}

	/**
	 * Переключить аккордион с товарами из корзины
	 */
	toggleBasketItemsAccordion(index: number): void {
		const currentMap = new Map(this.basketItemsExpanded());
		const currentValue = currentMap.get(index) || false;
		currentMap.set(index, !currentValue);
		this.basketItemsExpanded.set(currentMap);
	}

	// ============================================
	// GETTERS
	// ============================================

	getProductsForSelect(index: number): ProductOutputExtended[] {
		return this.productsForSelects().get(index) || [];
	}

	getEditingProductHitIdForSelect(index: number): number | null {
		const selectedProduct = this.selectedProducts()[index];
		if (!selectedProduct) return null;

		const savedHitId = this.productHitIds().get(index);
		if (savedHitId) return savedHitId;

		const products = this.getProductsForSelect(index);
		const foundProduct = products.find(p => String(p.id) === String(selectedProduct.id));
		return foundProduct?._hitId || null;
	}

	isProductInEditingMode(index: number): boolean {
		return this.isEditingMode().get(index) === true;
	}

	isLoadingForSelect(index: number): boolean {
		return this.loadingForSelects().get(index) || false;
	}

	getSearchQueryForSelect(index: number): string {
		return this.searchQueries().get(index) || '';
	}

	getQuantityForSelect(index: number): number {
		return this.productQuantities().get(index) || 1;
	}

	getProductLabel(product: ProductOutputExtended): string {
		if (!product) return '';
		const brand = product.brand?.name || '';
		const oem = product.oem || '';
		const name = product.name || '';
		return `${brand} ${oem} ${name}`.trim();
	}

	getProductStockType(product: ProductOutputExtended): StockType | null | undefined {
		return product._stockType as StockType | null | undefined;
	}

	getBasketItemsForProduct(index: number): Any[] {
		const hitId = this.productHitIds().get(index);
		if (!hitId) return [];

		return this.basketOffers().filter(offer => {
			const basketItemHitId = (offer.basketItem as Any)?.hitId;
			return basketItemHitId === hitId && offer.basketItem;
		});
	}

	/**
	 * Проверяет статус товара в корзине
	 * @param index - Индекс товара в списке
	 * @returns 'exact' - количество точно совпадает, 'sufficient' - достаточно, но не совпадает, 'insufficient' - недостаточно или нет товаров
	 */
	getProductQuantityStatus(index: number): 'exact' | 'sufficient' | 'insufficient' {
		const basketItems = this.getBasketItemsForProduct(index);
		if (basketItems.length === 0) {
			return 'insufficient';
		}

		// Суммируем количество всех товаров в корзине для данного hitId
		const totalQuantityInBasket = basketItems.reduce((sum, offer) => {
			const quantity = offer.basketItem?.quantity || offer.basketItem?.qty || 0;
			return sum + quantity;
		}, 0);

		// Получаем запрашиваемое количество
		const requestedQuantity = this.getQuantityForSelect(index);

		// Проверяем статус
		if (totalQuantityInBasket === requestedQuantity) {
			return 'exact';
		} else if (totalQuantityInBasket >= requestedQuantity) {
			return 'sufficient';
		} else {
			return 'insufficient';
		}
	}

	/**
	 * Получает описание статуса количества товаров в корзине
	 * @param index - Индекс товара в списке
	 * @returns Текстовое описание статуса
	 */
	getProductQuantityStatusText(index: number): string {
		const status = this.getProductQuantityStatus(index);
		const basketItems = this.getBasketItemsForProduct(index);

		if (status === 'insufficient' && basketItems.length === 0) {
			return 'Нет товаров в корзине';
		}

		// Суммируем количество всех товаров в корзине
		const totalQuantityInBasket = basketItems.reduce((sum, offer) => {
			const quantity = offer.basketItem?.quantity || offer.basketItem?.qty || 0;
			return sum + quantity;
		}, 0);

		// Получаем запрашиваемое количество
		const requestedQuantity = this.getQuantityForSelect(index);

		if (status === 'exact') {
			return 'Количество совпадает';
		} else if (status === 'sufficient') {
			return `Больше товаров в корзине (${totalQuantityInBasket} > ${requestedQuantity})`;
		} else {
			return `Меньше товаров в корзине (${totalQuantityInBasket} < ${requestedQuantity})`;
		}
	}

	/**
	 * Проверяет, достаточно ли товаров в корзине для данного товара
	 * @param index - Индекс товара в списке
	 * @returns true - если есть товары в корзине И сумма количеств >= запрашиваемому количеству, иначе false
	 * @deprecated Используйте getProductQuantityStatus вместо этого метода
	 */
	isProductQuantitySatisfied(index: number): boolean {
		const status = this.getProductQuantityStatus(index);
		return status === 'exact' || status === 'sufficient';
	}

	isBasketItemsExpanded(index: number): boolean {
		return this.basketItemsExpanded().get(index) || false;
	}

	trackByIndex(index: number): number {
		return index;
	}

	// ============================================
	// PRIVATE METHODS
	// ============================================

	/**
	 * Синхронизация items из backend с локальным состоянием
	 * ВАЖНО: Обрабатывает как пустой список (когда все товары удалены), так и список с товарами
	 */
	private syncItemsToLocalState(items: OfferRequestItemOutput[]): void {
		const sortedItems = [...items].sort((a, b) => a.order - b.order);

		const products: Array<ProductOutputExtended | null> = [];
		const quantities = new Map<number, number>();
		const hitIds = new Map<number, number>();
		const itemIds = new Map<number, number>();
		const editingMode = new Map<number, boolean>();

		// Обрабатываем все товары из списка
		for (let i = 0; i < sortedItems.length; i++) {
			const item = sortedItems[i];

			const product: ProductOutputExtended = item.product
				? {
						id: item.product.id, // Оставляем как number
						name: item.product.name || '',
						oem: item.product.oem || '',
						brand: {
							id: item.product.brand.id,
							name: item.product.brand.name,
							code: item.product.brand.code,
							dateCreate: new Date(),
							mainBrandId: 0,
							markDeletion: false,
							treated: false,
						},
						brandId: item.product.brand.id,
						crosses: [],
						dateCreate: new Date(),
						images: [],
						params: [],
						_hitId: item.hitId,
					}
				: {
						id: item.productId, // Оставляем как number
						name: '',
						oem: '',
						brand: {
							id: 0,
							name: '',
							code: '',
							dateCreate: new Date(),
							mainBrandId: 0,
							markDeletion: false,
							treated: false,
						},
						brandId: 0,
						crosses: [],
						dateCreate: new Date(),
						images: [],
						params: [],
						_hitId: item.hitId,
					};

			products.push(product);
			quantities.set(i, item.quantity);
			hitIds.set(i, item.hitId);
			itemIds.set(i, item.id);
			editingMode.set(i, false);

			this.initSearchForSelect(i);
		}

		// ВСЕГДА добавляем пустой select в конце для добавления нового товара
		// Даже если список пустой, должен быть хотя бы один пустой select
		products.push(null);
		quantities.set(products.length - 1, 1);
		editingMode.set(products.length - 1, true);
		this.initSearchForSelect(products.length - 1);

		this.selectedProducts.set(products);
		this.productQuantities.set(quantities);
		this.productHitIds.set(hitIds);
		this.productItemIds.set(itemIds);
		this.isEditingMode.set(editingMode);

		this.logger.info('[ProductList] syncItemsToLocalState completed:', {
			itemsCount: items.length,
			productsCount: products.length,
			hitIds: Array.from(hitIds.entries()),
			itemIds: Array.from(itemIds.entries()),
		});
	}

	/**
	 * Инициализация поиска для select
	 */
	private initSearchForSelect(index: number): void {
		if (this.searchSubjects.has(index)) return;

		const searchSubject = new Subject<string>();
		this.searchSubjects.set(index, searchSubject);

		searchSubject
			.pipe(
				debounceTime(300),
				distinctUntilChanged(),
				switchMap(query => this.searchProducts(query, index)),
				takeUntil(this.destroy$),
			)
			.subscribe({
				next: products => {
					const currentProducts = new Map(this.productsForSelects());
					currentProducts.set(index, products);
					this.productsForSelects.set(currentProducts);

					const currentLoading = new Map(this.loadingForSelects());
					currentLoading.set(index, false);
					this.loadingForSelects.set(currentLoading);
				},
				error: _error => {
					this.messageService.add({
						severity: 'error',
						summary: 'Ошибка',
						detail: 'Не удалось выполнить поиск товаров',
					});

					const currentLoading = new Map(this.loadingForSelects());
					currentLoading.set(index, false);
					this.loadingForSelects.set(currentLoading);
				},
			});
	}

	/**
	 * Поиск товаров по query
	 */
	private searchProducts(query: string, index: number): Promise<ProductOutputExtended[]> {
		if (!query || query.trim().length < 2) {
			const currentProducts = new Map(this.productsForSelects());
			currentProducts.set(index, []);
			this.productsForSelects.set(currentProducts);
			return Promise.resolve([]);
		}

		const currentLoading = new Map(this.loadingForSelects());
		currentLoading.set(index, true);
		this.loadingForSelects.set(currentLoading);

		return new Promise((resolve, reject) => {
			this.offersService
				.getProductSearch(query.trim(), 0)
				.pipe(
					map((productSearchResults: Any[]) => {
						return productSearchResults.map(ps => {
							const product = {
								id: String(ps.id),
								name: ps.name || '',
								oem: ps.oem || '',
								brand: {
									id: 0,
									name: ps.brand || '',
									code: ps.brand || '',
									dateCreate: new Date(),
									mainBrandId: 0,
									markDeletion: false,
									treated: false,
								},
								brandId: 0,
								crosses: [],
								dateCreate: new Date(),
								images: [],
								params: [],
								_hitId: ps.hitId,
								_stockType: ps.stockType,
							} as unknown as ProductOutputExtended;
							return product;
						});
					}),
				)
				.subscribe({
					next: products => resolve(products),
					error: error => reject(error),
				});
		});
	}
}
