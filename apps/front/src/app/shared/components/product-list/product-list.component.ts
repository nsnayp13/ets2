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
import { InputNumberModule } from 'primeng/inputnumber';
import { MessageService } from 'primeng/api';
import { Subject, debounceTime, distinctUntilChanged, switchMap, takeUntil, map } from 'rxjs';
import { ProductOutput, StockType } from '@common/back-gql/graphql';
import { OffersService } from '../../../pages/site/offers-page/services/offers.service';
import { OfferRequestFacade, OfferRequestItemOutput } from '../../facades/offer-request.facade';
import { CircleStatusComponent } from '@ui/components/circle-status/circle-status.component';
import { LoggerService } from '../../../core/services/logger.service';
import { NumberFormatPipe } from '@shared/pipes/number-format.pipe';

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
		InputNumberModule,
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

	/**
	 * Тип сортировки товаров
	 */
	sortType = input<'dateAdded' | 'dateAddedToBasket' | 'alphabetical' | 'inStock' | 'price'>(
		'dateAdded',
	);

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

	/**
	 * Публичный метод для явного обновления сортировки
	 * Вызывается из родительского компонента при изменении sortType
	 * @param newSortType - Новый тип сортировки (опционально, если не передан, используется текущий sortType)
	 */
	updateSort(
		newSortType?: 'dateAdded' | 'dateAddedToBasket' | 'alphabetical' | 'inStock' | 'price',
	): void {
		// ВАЖНО: Создаем временный computed signal с новым sortType для правильной сортировки
		// если передан новый тип сортировки
		const items = this.items();
		const basketOffers = this.basketOffers();

		if (items.length === 0) {
			this.syncItemsToLocalState([]);
			return;
		}

		const sorted = [...items];

		// Используем переданный sortType или текущий
		const currentSortType = newSortType ?? this.sortType();

		// Применяем сортировку вручную с учетом нового типа
		let sortedItems: typeof items;
		switch (currentSortType) {
			case 'dateAdded':
				sortedItems = sorted.sort((a, b) => {
					const dateA = new Date(a.dateCreate).getTime();
					const dateB = new Date(b.dateCreate).getTime();
					return dateA - dateB; // Старые сначала
				});
				break;
			case 'dateAddedToBasket':
				sortedItems = sorted.sort((a, b) => {
					const basketItemsA = basketOffers.filter((offer: Any) => {
						const basketItemHitId = (offer.basketItem as Any)?.hitId;
						return basketItemHitId === a.hitId && offer.basketItem;
					});
					const basketItemsB = basketOffers.filter((offer: Any) => {
						const basketItemHitId = (offer.basketItem as Any)?.hitId;
						return basketItemHitId === b.hitId && offer.basketItem;
					});
					const dateA =
						basketItemsA.length > 0
							? Math.min(
									...basketItemsA.map((offer: Any) => {
										const date = offer.basketItem?.dateCreate;
										return date ? new Date(date).getTime() : Infinity;
									}),
								)
							: Infinity;
					const dateB =
						basketItemsB.length > 0
							? Math.min(
									...basketItemsB.map((offer: Any) => {
										const date = offer.basketItem?.dateCreate;
										return date ? new Date(date).getTime() : Infinity;
									}),
								)
							: Infinity;
					if (dateA === Infinity && dateB === Infinity) return 0;
					if (dateA === Infinity) return 1;
					if (dateB === Infinity) return -1;
					return dateB - dateA;
				});
				break;
			case 'alphabetical':
				sortedItems = sorted.sort((a, b) => {
					const oemA = (a.product?.oem || '').toLowerCase();
					const oemB = (b.product?.oem || '').toLowerCase();
					return oemA.localeCompare(oemB, 'ru');
				});
				break;
			case 'inStock':
				sortedItems = sorted.sort((a, b) => {
					const basketItemsA = basketOffers.filter((offer: Any) => {
						const basketItemHitId = (offer.basketItem as Any)?.hitId;
						return basketItemHitId === a.hitId && offer.basketItem;
					});
					const basketItemsB = basketOffers.filter((offer: Any) => {
						const basketItemHitId = (offer.basketItem as Any)?.hitId;
						return basketItemHitId === b.hitId && offer.basketItem;
					});
					const minSrokA =
						basketItemsA.length > 0
							? Math.min(
									...basketItemsA.map(
										(offer: Any) => offer.delivery?.srok ?? Infinity,
									),
								)
							: Infinity;
					const minSrokB =
						basketItemsB.length > 0
							? Math.min(
									...basketItemsB.map(
										(offer: Any) => offer.delivery?.srok ?? Infinity,
									),
								)
							: Infinity;
					if (minSrokA === 0 && minSrokB !== 0) return -1;
					if (minSrokA !== 0 && minSrokB === 0) return 1;
					if (minSrokA === Infinity && minSrokB === Infinity) return 0;
					if (minSrokA === Infinity) return 1;
					if (minSrokB === Infinity) return -1;
					return minSrokA - minSrokB;
				});
				break;
			case 'price':
				sortedItems = sorted.sort((a, b) => {
					const basketItemsA = basketOffers.filter((offer: Any) => {
						const basketItemHitId = (offer.basketItem as Any)?.hitId;
						return basketItemHitId === a.hitId && offer.basketItem;
					});
					const basketItemsB = basketOffers.filter((offer: Any) => {
						const basketItemHitId = (offer.basketItem as Any)?.hitId;
						return basketItemHitId === b.hitId && offer.basketItem;
					});
					const minPriceA =
						basketItemsA.length > 0
							? Math.min(
									...basketItemsA.map((offer: Any) => {
										return (
											offer.basketItem?.price ??
											offer.prices?.price ??
											Infinity
										);
									}),
								)
							: Infinity;
					const minPriceB =
						basketItemsB.length > 0
							? Math.min(
									...basketItemsB.map((offer: Any) => {
										return (
											offer.basketItem?.price ??
											offer.prices?.price ??
											Infinity
										);
									}),
								)
							: Infinity;
					if (minPriceA === Infinity && minPriceB === Infinity) return 0;
					if (minPriceA === Infinity) return 1;
					if (minPriceB === Infinity) return -1;
					return minPriceB - minPriceA; // По убыванию цены (дорогие сверху)
				});
				break;
			default:
				sortedItems = sorted;
		}

		this.syncItemsToLocalState(sortedItems);
	}

	// ============================================
	// SIGNALS - Internal State
	// ============================================

	/**
	 * Товары из backend (через facade)
	 */
	items = computed(() => this.offerRequestFacade.items());

	/**
	 * Computed signal для отслеживания изменений sortType
	 * Используется для гарантии реактивности при изменении input signal
	 */
	private sortTypeTracked = computed(() => {
		const sortType = this.sortType();
		// Возвращаем объект для гарантии создания новой ссылки при изменении
		return { sortType };
	});

	/**
	 * Отсортированные товары согласно выбранному типу сортировки
	 */
	sortedItems = computed(() => {
		// ВАЖНО: Читаем все зависимости В НАЧАЛЕ для правильного отслеживания
		const items = this.items();
		const sortType = this.sortType();
		const basketOffers = this.basketOffers();

		if (items.length === 0) return items;

		// Создаем копию массива для безопасной сортировки
		const sorted = [...items];

		switch (sortType) {
			case 'dateAdded':
				// Сортировка по дате добавления в проценку (dateCreate)
				sorted.sort((a, b) => {
					const dateA = new Date(a.dateCreate).getTime();
					const dateB = new Date(b.dateCreate).getTime();
					return dateA - dateB; // Старые сначала
				});
				return sorted;

			case 'dateAddedToBasket':
				// Сортировка по дате добавления в корзину
				sorted.sort((a, b) => {
					const basketItemsA = basketOffers.filter((offer: Any) => {
						const basketItemHitId = (offer.basketItem as Any)?.hitId;
						return basketItemHitId === a.hitId && offer.basketItem;
					});
					const basketItemsB = basketOffers.filter((offer: Any) => {
						const basketItemHitId = (offer.basketItem as Any)?.hitId;
						return basketItemHitId === b.hitId && offer.basketItem;
					});

					// Находим самую раннюю дату добавления в корзину для каждого товара
					const dateA =
						basketItemsA.length > 0
							? Math.min(
									...basketItemsA.map((offer: Any) => {
										const date = offer.basketItem?.dateCreate;
										return date ? new Date(date).getTime() : Infinity;
									}),
								)
							: Infinity;
					const dateB =
						basketItemsB.length > 0
							? Math.min(
									...basketItemsB.map((offer: Any) => {
										const date = offer.basketItem?.dateCreate;
										return date ? new Date(date).getTime() : Infinity;
									}),
								)
							: Infinity;

					// Товары без корзины идут в конец
					if (dateA === Infinity && dateB === Infinity) return 0;
					if (dateA === Infinity) return 1;
					if (dateB === Infinity) return -1;

					return dateB - dateA; // Новые сначала
				});
				return sorted;

			case 'alphabetical':
				// Сортировка по алфавиту (по артикулу - oem)
				sorted.sort((a, b) => {
					const oemA = (a.product?.oem || '').toLowerCase();
					const oemB = (b.product?.oem || '').toLowerCase();
					return oemA.localeCompare(oemB, 'ru');
				});
				return sorted;

			case 'inStock':
				// Сортировка по наличию в корзине (srok 0 приоритет)
				sorted.sort((a, b) => {
					const basketItemsA = basketOffers.filter((offer: Any) => {
						const basketItemHitId = (offer.basketItem as Any)?.hitId;
						return basketItemHitId === a.hitId && offer.basketItem;
					});
					const basketItemsB = basketOffers.filter((offer: Any) => {
						const basketItemHitId = (offer.basketItem as Any)?.hitId;
						return basketItemHitId === b.hitId && offer.basketItem;
					});

					// Находим минимальный srok для каждого товара (0 - в наличии)
					const minSrokA =
						basketItemsA.length > 0
							? Math.min(
									...basketItemsA.map(
										(offer: Any) => offer.delivery?.srok ?? Infinity,
									),
								)
							: Infinity;
					const minSrokB =
						basketItemsB.length > 0
							? Math.min(
									...basketItemsB.map(
										(offer: Any) => offer.delivery?.srok ?? Infinity,
									),
								)
							: Infinity;

					// Товары с srok 0 идут первыми, затем по возрастанию srok
					if (minSrokA === 0 && minSrokB !== 0) return -1;
					if (minSrokA !== 0 && minSrokB === 0) return 1;
					if (minSrokA === Infinity && minSrokB === Infinity) return 0;
					if (minSrokA === Infinity) return 1;
					if (minSrokB === Infinity) return -1;

					return minSrokA - minSrokB;
				});
				return sorted;

			case 'price':
				// Сортировка по цене за 1 шт (минимальная цена по всем позициям в корзине)
				sorted.sort((a, b) => {
					const basketItemsA = basketOffers.filter((offer: Any) => {
						const basketItemHitId = (offer.basketItem as Any)?.hitId;
						return basketItemHitId === a.hitId && offer.basketItem;
					});
					const basketItemsB = basketOffers.filter((offer: Any) => {
						const basketItemHitId = (offer.basketItem as Any)?.hitId;
						return basketItemHitId === b.hitId && offer.basketItem;
					});

					// Находим минимальную цену для каждого товара
					const minPriceA =
						basketItemsA.length > 0
							? Math.min(
									...basketItemsA.map((offer: Any) => {
										return (
											offer.basketItem?.price ??
											offer.prices?.price ??
											Infinity
										);
									}),
								)
							: Infinity;
					const minPriceB =
						basketItemsB.length > 0
							? Math.min(
									...basketItemsB.map((offer: Any) => {
										return (
											offer.basketItem?.price ??
											offer.prices?.price ??
											Infinity
										);
									}),
								)
							: Infinity;

					// Товары без корзины идут в конец
					if (minPriceA === Infinity && minPriceB === Infinity) return 0;
					if (minPriceA === Infinity) return 1;
					if (minPriceB === Infinity) return -1;

					return minPriceB - minPriceA; // По убыванию цены (дорогие сверху)
				});
				return sorted;

			default:
				return sorted;
		}
	});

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

	/**
	 * Открытые панели аккордиона (массив значений)
	 */
	activeAccordionPanels = signal<number[]>([]);

	/**
	 * Индекс выбранного товара для просмотра offers (для выделения аккордиона)
	 */
	selectedProductIndex = signal<number | null>(null);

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
		// Используем sortedItems для применения сортировки
		effect(
			() => {
				// ВАЖНО: Явно читаем sortType для правильного отслеживания изменений input signal
				const _sortType = this.sortType();
				// Читаем sortedItems - это автоматически отследит все его зависимости
				// (sortType уже прочитан выше, items, basketOffers)
				const sortedItems = this.sortedItems();
				this.syncItemsToLocalState(sortedItems);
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

		// ВАЖНО: Effect для отслеживания изменений sortType создается в ngOnInit
		// после инициализации input signals, чтобы гарантировать правильное отслеживание
		// Используем sortTypeTracked computed signal для гарантии отслеживания изменений
		// ВАЖНО: Этот effect должен отслеживать изменения sortType через sortTypeTracked
		effect(
			() => {
				// Читаем sortTypeTracked для отслеживания изменений input signal
				const _sortTypeTracked = this.sortTypeTracked();
				// При изменении sortType явно вызываем синхронизацию с отсортированными данными
				const sortedItems = this.sortedItems();
				this.syncItemsToLocalState(sortedItems);
			},
			{ allowSignalWrites: true },
		);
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
	 * Обработчик удаления товара
	 * Удаляет товар из проценки и из корзины
	 */
	async onDeleteProduct(index: number): Promise<void> {
		const itemId = this.productItemIds().get(index);

		// Если есть itemId, удаляем товар с бекенда (это также удалит товар из корзины)
		if (itemId) {
			try {
				await this.offerRequestFacade.removeItem(itemId);

				// ВАЖНО: После удаления товара с бекенда синхронизируем состояние
				// Используем sortedItems() чтобы сохранить текущую сортировку
				// Это перестроит массив selectedProducts правильно, убрав удаленный товар
				// и оставив только одну форму добавления снизу
				const sortedItems = this.sortedItems();
				this.syncItemsToLocalState(sortedItems);

				this.itemsChanged.emit();
			} catch (error) {
				this.messageService.add({
					severity: 'error',
					summary: 'Ошибка',
					detail: 'Не удалось удалить товар',
				});
				this.logger.error('[ProductList] Failed to delete product:', error);
			}
		} else {
			// Если нет itemId, просто синхронизируем состояние с отсортированными items
			// Используем sortedItems() чтобы сохранить текущую сортировку
			const sortedItems = this.sortedItems();
			this.syncItemsToLocalState(sortedItems);

			this.itemsChanged.emit();
		}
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

		// Сохраняем индекс выбранного товара для выделения аккордиона
		this.selectedProductIndex.set(index);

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

	/**
	 * Обработчик изменения состояния аккордиона
	 * @param event - Событие изменения аккордиона с массивом открытых значений
	 */
	onAccordionChange(event: { value?: number[] }): void {
		if (event && event.value && Array.isArray(event.value)) {
			this.activeAccordionPanels.set(event.value);
		}
	}

	/**
	 * Проверяет, открыта ли панель аккордиона с указанным индексом
	 * @param index - Индекс панели
	 * @returns true если панель открыта
	 */
	isAccordionPanelActive(index: number): boolean {
		return this.activeAccordionPanels().includes(index);
	}

	/**
	 * Проверяет, выбран ли товар для просмотра offers (для выделения аккордиона)
	 * @param index - Индекс товара
	 * @returns true если товар выбран
	 */
	isProductSelected(index: number): boolean {
		return this.selectedProductIndex() === index;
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
	 * @returns Текстовое описание статуса с информацией о товарах в корзине
	 */
	getProductQuantityStatusText(index: number): string {
		const basketItems = this.getBasketItemsForProduct(index);

		if (basketItems.length === 0) {
			return '';
		}

		// Формируем строку с информацией о всех товарах в корзине
		const itemsInfo = basketItems.map(item => {
			const brand = item.brand || '-';
			const article = item.oem || '-';
			const price = item.basketItem?.price || item.prices?.price || 0;
			const qty = item.basketItem?.quantity || item.basketItem?.qty || 0;
			return `${brand} ${article} x ${qty} шт x ${new NumberFormatPipe().transform(price)} ₽`;
		});

		return itemsInfo.join(' | ');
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

	trackByIndex(index: number, product: ProductOutputExtended | null): number | string {
		// Используем ID товара для правильного отслеживания при сортировке
		if (product && product.id) {
			return product.id;
		}
		// Для пустых select используем индекс
		return `empty-${index}`;
	}

	// ============================================
	// PRIVATE METHODS
	// ============================================

	/**
	 * Синхронизация items из backend с локальным состоянием
	 * ВАЖНО: Обрабатывает как пустой список (когда все товары удалены), так и список с товарами
	 * ВАЖНО: items уже отсортированы в sortedItems computed signal, поэтому не сортируем повторно
	 */
	private syncItemsToLocalState(items: OfferRequestItemOutput[]): void {
		const sortedItems = [...items]; // items уже отсортированы из sortedItems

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

		// Принудительно создаем новый массив для гарантии обновления UI
		this.selectedProducts.set([...products]);
		this.productQuantities.set(new Map(quantities));
		this.productHitIds.set(new Map(hitIds));
		this.productItemIds.set(new Map(itemIds));
		this.isEditingMode.set(new Map(editingMode));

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
