import {
	ChangeDetectionStrategy,
	Component,
	computed,
	effect,
	inject,
	OnDestroy,
	OnInit,
	signal,
	ViewChild,
	ElementRef,
} from '@angular/core';
import { trigger, state, style, transition, animate } from '@angular/animations';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { Splitter } from 'primeng/splitter';
import { Select } from 'primeng/select';
import { TextareaModule } from 'primeng/textarea';
import { ButtonModule } from 'primeng/button';
import { FileUploadModule } from 'primeng/fileupload';
import { MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { AvatarModule } from 'primeng/avatar';
import { MenuModule } from 'primeng/menu';
import { ProductOutput, OfferCalculated, ProductSearch, StockType } from '@common/back-gql/graphql';
import { Subject, debounceTime, distinctUntilChanged, switchMap, takeUntil, map } from 'rxjs';
import { OffersListComponent } from '../../../shared/components/offers-list/offers-list.component';
import { OffersService } from '../../site/offers-page/services/offers.service';
import { CircleStatusComponent } from '@ui/components/circle-status/circle-status.component';
import { GET_BASKET } from '../../../pages/site/cart-page/grpaphql/get-basket.query';
import { BasketModel } from '@common/back-gql/graphql';
import { BasketFacade } from '../../../shared/facades/basket.facade';
import { OfferRequestFacade } from '../../../shared/facades/offer-request.facade';
import { AudioRecorderComponent } from '../../../shared/components/audio-recorder/audio-recorder.component';
import { ProductListComponent } from '../../../shared/components/product-list/product-list.component';
import { OFFER_REQUEST_MESSAGE_ADDED } from './graphql/offer-request.subscriptions';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

/**
 * Константа basketId для компонента проценки.
 * Используется для работы с конкретной корзиной независимо от активной корзины пользователя.
 */
export const PROCENKI_BASKET_ID = 742831;

/**
 * Расширенный ProductOutput с дополнительными полями из productSearch
 */
interface ProductOutputExtended extends ProductOutput {
	_hitId?: number;
	_stockType?: number | null;
}

@Component({
	selector: 'ets-procenki',
	standalone: true,
	imports: [
		CommonModule,
		FormsModule,
		Splitter,
		Select,
		TextareaModule,
		ButtonModule,
		FileUploadModule,
		ToastModule,
		AvatarModule,
		MenuModule,
		OffersListComponent,
		CircleStatusComponent,
		AudioRecorderComponent,
		ProductListComponent,
	],
	providers: [MessageService],
	templateUrl: './procenki.component.html',
	styleUrl: './procenki.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
	animations: [
		trigger('slideToggle', [
			state(
				'false',
				style({
					height: '0px',
					opacity: 0,
					overflow: 'hidden',
				}),
			),
			state(
				'true',
				style({
					height: '*',
					opacity: 1,
				}),
			),
			transition('false <=> true', animate('200ms ease-in-out')),
		]),
	],
})
export class ProcenkiComponent implements OnInit, OnDestroy {
	private apollo = inject(Apollo);
	private messageService = inject(MessageService);
	private offersService = inject(OffersService);
	private basketFacade = inject(BasketFacade);
	private offerRequestFacade = inject(OfferRequestFacade);
	private route = inject(ActivatedRoute);
	private router = inject(Router);

	// ID текущей проценки
	currentOfferRequestId = signal<number | null>(null);

	// Экспортируем константу для использования в шаблоне
	readonly PROCENKI_BASKET_ID = PROCENKI_BASKET_ID;

	// Данные для группы select товаров
	selectedProducts = signal<Array<ProductOutputExtended | null>>([null]);
	productQuantities = signal<Map<number, number>>(new Map([[0, 1]])); // По умолчанию 1
	productsForSelects = signal<Map<number, ProductOutputExtended[]>>(new Map());
	loadingForSelects = signal<Map<number, boolean>>(new Map());
	searchQueries = signal<Map<number, string>>(new Map());

	// Сохранение hitId для каждого товара (по индексу в selectedProducts)
	productHitIds = signal<Map<number, number>>(new Map());

	// Сопоставление индексов товаров с ID items из backend
	// Используется для обновления и удаления товаров на бекенде
	productItemIds = signal<Map<number, number>>(new Map());

	// Флаг режима редактирования для каждого товара (по индексу)
	// true - режим редактирования (показывается select), false - режим просмотра (показывается строка)
	isEditingMode = signal<Map<number, boolean>>(new Map());

	// Состояние открытия/закрытия аккордиона с товарами из корзины для каждого товара (по индексу)
	basketItemsExpanded = signal<Map<number, boolean>>(new Map());

	// Активный товар (индекс) и его offers
	activeProductIndex = signal<number | null>(null);
	offers = signal<OfferCalculated[]>([]);
	loadingOffers = signal<boolean>(false);

	// Computed сигналы для получения productId и hitId активного товара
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

	// Сумма корзины проценки
	basketSum = signal<number | null>(null);
	loadingBasketSum = signal<boolean>(false);
	// Товары из корзины проценки (для отображения под товарами в списке)
	basketOffers = signal<OfferCalculated[]>([]);

	/**
	 * Стор для кэширования offers по productId
	 * Ключ: productId (string), Значение: {offers: OfferCalculated[], timestamp: Date}
	 */
	private offersStore = signal<Map<string, { offers: OfferCalculated[]; timestamp: Date }>>(
		new Map(),
	);

	/**
	 * Время жизни кэша offers (в миллисекундах)
	 * 1 час = 60 * 60 * 1000 = 3600000 мс
	 */
	private readonly OFFERS_CACHE_TTL = 60 * 60 * 1000; // 1 час

	// Subject для debounce поиска по каждому select
	private searchSubjects = new Map<number, Subject<string>>();
	private destroy$ = new Subject<void>();

	// Данные для чата
	messageText = '';
	attachedFiles: File[] = [];
	messages = signal<
		Array<{
			id: number;
			text: string;
			isOwn: boolean;
			avatar?: string;
			avatarLabel?: string;
			image?: string;
			audioUrl?: string;
			timestamp: Date;
		}>
	>([]);

	@ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

	constructor() {
		// Подписываемся на изменения корзины через BasketFacade
		// При любом изменении корзины (добавление, удаление, обновление) перезагружаем корзину проценки
		effect(() => {
			this.basketFacade.basketUpdated(); // Отслеживаем изменения корзины
			// Перезагружаем корзину проценки при любом изменении корзины
			// Это безопасно, так как запрос идет только для конкретной корзины (PROCENKI_BASKET_ID)
			this.loadBasketSum();
		});

		// Синхронизируем messages из facade с локальным состоянием
		effect(() => {
			const facadeMessages = this.offerRequestFacade.messages();
			this.messages.set(
				facadeMessages.map(msg => ({
					id: msg.id,
					text: msg.content,
					isOwn: msg.role === 'user',
					avatarLabel: msg.role === 'user' ? 'Я' : 'AI',
					image: msg.attachmentType === 'image' ? msg.attachmentUrl : undefined,
					audioUrl: msg.attachmentType === 'audio' ? msg.attachmentUrl : undefined,
					timestamp: new Date(msg.dateCreate),
				})),
			);
		});
	}

	async ngOnInit(): Promise<void> {
		// Проверяем параметр id в роуте ПЕРВЫМ ДЕЛОМ
		const id = this.route.snapshot.paramMap.get('id');

		if (id) {
			// Загружаем существующую проценку
			await this.loadExistingOfferRequest(+id);
		} else {
			// Создаем новую проценку
			await this.createNewOfferRequest();
		}

		// Подписываемся на новые сообщения в чате
		this.subscribeToMessages();

		// Инициализируем поиск для первого select
		this.initSearchForSelect(0);
		// Первый select по умолчанию в режиме редактирования (так как он пустой)
		const currentEditingMode = new Map(this.isEditingMode());
		currentEditingMode.set(0, true);
		this.isEditingMode.set(currentEditingMode);

		// Загружаем состояние корзины проценки
		this.loadBasketSum();
	}

	/**
	 * Загрузить существующую проценку по ID
	 */
	async loadExistingOfferRequest(id: number): Promise<void> {
		try {
			await this.offerRequestFacade.loadOfferRequest(id);
			this.currentOfferRequestId.set(id);

			// Загружаем товары из проценки и преобразуем их в формат компонента
			const items = this.offerRequestFacade.items();

			if (items.length > 0) {
				// Сортируем по order для правильного порядка отображения
				const sortedItems = [...items].sort((a, b) => a.order - b.order);

				// Преобразуем items в selectedProducts
				const products: Array<ProductOutputExtended | null> = [];
				const quantities = new Map<number, number>();
				const hitIds = new Map<number, number>();
				const itemIds = new Map<number, number>();
				const editingMode = new Map<number, boolean>();

				for (let i = 0; i < sortedItems.length; i++) {
					const item = sortedItems[i];

					// Используем данные product из GraphQL ResolveField
					const product: ProductOutputExtended = item.product
						? {
								id: item.product.id,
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
								// Fallback если product не загружен (не должно происходить)
								id: item.productId,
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
					editingMode.set(i, false); // Все товары в режиме просмотра

					// Инициализируем поиск для каждого select (на случай редактирования)
					this.initSearchForSelect(i);
				}

				// Добавляем пустой select в конце для добавления нового товара
				products.push(null);
				quantities.set(products.length - 1, 1);
				editingMode.set(products.length - 1, true);
				this.initSearchForSelect(products.length - 1);

				// Обновляем все сигналы
				this.selectedProducts.set(products);
				this.productQuantities.set(quantities);
				this.productHitIds.set(hitIds);
				this.productItemIds.set(itemIds);
				this.isEditingMode.set(editingMode);

				// Загружаем детальную информацию о товарах асинхронно
				this.loadProductDetailsForItems(sortedItems);
			}

			this.messageService.add({
				severity: 'success',
				summary: 'Проценка загружена',
				detail: `Загружено товаров: ${items.length}`,
			});
		} catch (error: Any) {
			this.messageService.add({
				severity: 'error',
				summary: 'Ошибка',
				detail: error.message || 'Не удалось загрузить проценку',
			});
			// НЕ сбрасываем currentOfferRequestId при ошибке - id всё равно валиден
			// this.currentOfferRequestId.set(null);
		}
	}

	/**
	 * Загрузить детальную информацию о товарах из items
	 * (не требуется - данные загружаются через GraphQL ResolveField)
	 */
	private async loadProductDetailsForItems(_items: Any[]): Promise<void> {
		// Данные product загружаются через GraphQL @ResolveField в OfferRequestItemResolver
		// Ничего не делаем - все данные уже доступны в items[i].product
	}

	/**
	 * Создать новую проценку
	 */
	async createNewOfferRequest(): Promise<void> {
		try {
			const offerRequest = await this.offerRequestFacade.createOfferRequest('Новая проценка');
			this.currentOfferRequestId.set(offerRequest.id);

			// Обновляем URL без перезагрузки страницы
			this.router.navigate(['/admin/procenki', offerRequest.id], { replaceUrl: true });

			this.messageService.add({
				severity: 'success',
				summary: 'Проценка создана',
				detail: `ID: ${offerRequest.id}`,
			});
		} catch (error: Any) {
			this.messageService.add({
				severity: 'error',
				summary: 'Ошибка',
				detail: error.message || 'Не удалось создать проценку',
			});
		}
	}

	/**
	 * Загрузка суммы корзины проценки
	 */
	loadBasketSum(): void {
		this.loadingBasketSum.set(true);

		this.apollo
			.query<{ basket: BasketModel }>({
				query: GET_BASKET,
				variables: { id: PROCENKI_BASKET_ID },
				fetchPolicy: 'network-only',
			})
			.pipe(takeUntil(this.destroy$))
			.subscribe({
				next: ({ data }) => {
					const basket = data?.basket;
					const sum = basket?.sum ?? null;
					this.basketSum.set(sum !== null && !isNaN(Number(sum)) ? Number(sum) : null);
					// Сохраняем товары из корзины для отображения под товарами в списке
					this.basketOffers.set(basket?.offers || []);
					this.loadingBasketSum.set(false);
				},
				error: _error => {
					this.basketSum.set(null);
					this.basketOffers.set([]);
					this.loadingBasketSum.set(false);
				},
			});
	}

	/**
	 * Подписка на новые сообщения в чате через WebSocket
	 */
	private subscribeToMessages(): void {
		const offerRequestId = this.currentOfferRequestId();

		if (!offerRequestId) {
			return;
		}

		this.apollo
			.subscribe({
				query: OFFER_REQUEST_MESSAGE_ADDED,
				variables: { offerRequestId },
			})
			.pipe(takeUntil(this.destroy$))
			.subscribe({
				next: (result: Any) => {
					const newMessage = result.data.offerRequestMessageAdded;

					// Добавляем новое сообщение в facade
					this.offerRequestFacade.messages.update(messages => [
						...messages,
						{
							id: newMessage.id,
							offerRequestId: newMessage.offerRequestId,
							role: newMessage.role,
							content: newMessage.content,
							attachmentType: newMessage.attachmentType,
							attachmentUrl: newMessage.attachmentUrl,
							dateCreate: new Date(newMessage.dateCreate),
						},
					]);
				},
				error: _error => {
					// Subscription error handled silently
				},
			});
	}

	ngOnDestroy(): void {
		this.destroy$.next();
		this.destroy$.complete();
		// Завершаем все search subjects
		this.searchSubjects.forEach(subject => subject.complete());
		this.searchSubjects.clear();
	}

	/**
	 * Инициализация поиска для конкретного select
	 */
	initSearchForSelect(index: number): void {
		if (this.searchSubjects.has(index)) {
			return; // Уже инициализирован
		}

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
	 * Поиск товаров по query (OEM коду) для конкретного select через productSearch
	 */
	searchProducts(query: string, index: number): Promise<ProductOutputExtended[]> {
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
					map((productSearchResults: ProductSearch[]) => {
						// Преобразуем ProductSearch в ProductOutput для совместимости с select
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
									mainBrandId: null,
									markDeletion: false,
									treated: false,
								},
								brandId: 0,
								crosses: [],
								dateCreate: new Date(),
								images: [],
								params: [],
								// Сохраняем hitId и stockType для последующего использования
								_hitId: ps.hitId,
								_stockType: ps.stockType,
							} as unknown as ProductOutput & {
								_hitId: number;
								_stockType?: number | null;
							};
							return product;
						});
					}),
				)
				.subscribe({
					next: products => {
						resolve(products);
					},
					error: _error => {
						reject(_error);
					},
				});
		});
	}

	/**
	 * Обработчик изменения текста поиска в select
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
	 * Обработчик выбора товара в select по hitId (используется с optionValue="_hitId")
	 */
	onProductSelectByHitId(hitId: number | string | null, index: number): void {
		if (!hitId) {
			this.onProductSelect(null, index);
			return;
		}

		// Находим товар в списке опций по hitId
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
		const isClearing = !product && previousProduct; // Очистка товара
		const isChanging =
			product && previousProduct && String(product.id) !== String(previousProduct.id); // Изменение артикула
		const _isAdding = product && !previousProduct; // Добавление нового товара

		// Удаляем старый товар с бекенда при очистке или изменении артикула
		if ((isClearing || isChanging) && previousItemId) {
			try {
				await this.offerRequestFacade.removeItem(previousItemId);

				// Очищаем itemId
				const currentItemIds = new Map(this.productItemIds());
				currentItemIds.delete(index);
				this.productItemIds.set(currentItemIds);
			} catch {
				this.messageService.add({
					severity: 'error',
					summary: 'Ошибка',
					detail: 'Не удалось удалить товар',
				});
				return; // Прерываем операцию при ошибке
			}
		}

		// Сохраняем hitId если товар выбран
		if (product && product._hitId) {
			const currentHitIds = new Map(this.productHitIds());
			currentHitIds.set(index, product._hitId);
			this.productHitIds.set(currentHitIds);
		} else {
			// Очищаем hitId при удалении товара
			const currentHitIds = new Map(this.productHitIds());
			currentHitIds.delete(index);
			this.productHitIds.set(currentHitIds);
		}

		// Важно: используем товар из списка опций (productsForSelects), а не создаем новый объект
		// Это нужно для правильного сравнения в PrimeNG Select (сравнение по ссылке)
		let productToSave: ProductOutputExtended | null = null;
		if (product) {
			// Ищем товар в списке опций по id, чтобы использовать тот же объект
			const products = this.getProductsForSelect(index);
			const foundProduct = products.find(p => String(p.id) === String(product.id));

			if (foundProduct) {
				// Используем товар из списка опций (тот же объект для правильного сравнения в PrimeNG Select)
				// Сохраняем _hitId в объекте для использования в optionValue
				productToSave = foundProduct;
			} else {
				// Если товар не найден в списке опций, сохраняем его с _hitId для optionValue
				productToSave = product;
				// Добавляем в список опций для будущего использования (чтобы при редактировании он был доступен)
				const currentProductsForSelects = new Map(this.productsForSelects());
				const existingProducts = currentProductsForSelects.get(index) || [];
				currentProductsForSelects.set(index, [...existingProducts, productToSave]);
				this.productsForSelects.set(currentProductsForSelects);
			}
		}

		// Обновляем выбранный товар в store (используем объект из списка опций)
		currentProducts[index] = productToSave;
		this.selectedProducts.set(currentProducts);

		// Переключаемся в режим просмотра (закрываем режим редактирования)
		const currentEditingMode = new Map(this.isEditingMode());
		currentEditingMode.set(index, false);
		this.isEditingMode.set(currentEditingMode);

		// Если выбран товар (не null) и это был последний select, добавляем новый пустой select
		if (wasProductSelected && wasLastSelect) {
			const newIndex = currentProducts.length;
			this.selectedProducts.update(products => [...products, null]);
			// Устанавливаем количество по умолчанию для нового select
			const currentQuantities = new Map(this.productQuantities());
			currentQuantities.set(newIndex, 1);
			this.productQuantities.set(currentQuantities);
			// Устанавливаем режим редактирования для нового select (он пустой, поэтому должен быть в режиме редактирования)
			const currentEditingMode = new Map(this.isEditingMode());
			currentEditingMode.set(newIndex, true);
			this.isEditingMode.set(currentEditingMode);
			// Инициализируем поиск для нового select
			this.initSearchForSelect(newIndex);
		}

		// Если товар выбран, сразу загружаем offers и сохраняем в стор
		if (productToSave) {
			// Сохраняем товар в backend если проценка создана
			const offerRequestId = this.currentOfferRequestId();
			if (offerRequestId && productToSave._hitId) {
				try {
					const quantity = this.getQuantityForSelect(index);
					await this.offerRequestFacade.addItem(
						offerRequestId,
						Number(productToSave.id),
						productToSave._hitId,
						quantity,
						index,
					);

					// Сохраняем itemId из ответа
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
				} catch {
					this.messageService.add({
						severity: 'error',
						summary: 'Ошибка',
						detail: 'Не удалось сохранить товар в проценку',
					});
				}
			}

			// Устанавливаем активный товар, чтобы hitId сразу был доступен в OffersListComponent
			this.activeProductIndex.set(index);
			this.loadOfferListForProduct(productToSave, index, true); // true = сохранить в стор
		} else {
			// Если товар очищен, очищаем offerList для этого индекса
			this.clearOfferListForIndex(index);
		}
	}

	/**
	 * Переключение в режим редактирования товара
	 */
	onEditProduct(index: number): void {
		const currentProducts = [...this.selectedProducts()];
		const productToEdit = currentProducts[index];

		// Сохраняем товар в список для select, чтобы он был доступен для выбора и предвыбран
		if (productToEdit) {
			const currentProductsForSelects = new Map(this.productsForSelects());
			const existingProducts = currentProductsForSelects.get(index) || [];
			// Проверяем, что товара еще нет в списке (сравниваем по id)
			const productExists = existingProducts.some(
				p => String(p.id) === String(productToEdit.id),
			);
			if (!productExists) {
				currentProductsForSelects.set(index, [...existingProducts, productToEdit]);
				this.productsForSelects.set(currentProductsForSelects);
			}
		}

		// Переключаемся в режим редактирования (показываем select)
		const currentEditingMode = new Map(this.isEditingMode());
		currentEditingMode.set(index, true);
		this.isEditingMode.set(currentEditingMode);

		// НЕ удаляем hitId - он может понадобиться если пользователь выберет тот же товар
		// hitId останется сохраненным для этого индекса

		// Если редактировали активный товар, сбрасываем активность
		if (this.activeProductIndex() === index) {
			this.activeProductIndex.set(null);
			this.offers.set([]);
		}
	}

	/**
	 * Обработчик клика на строку товара в режиме просмотра
	 */
	onProductRowClick(index: number): void {
		const product = this.selectedProducts()[index];
		if (!product) return;

		// Проверяем наличие hitId для этого товара
		const hitId = this.productHitIds().get(index);
		if (!hitId) {
			this.messageService.add({
				severity: 'warn',
				summary: 'Предупреждение',
				detail: 'Не удалось найти идентификатор поиска товара. Пожалуйста, выберите товар заново.',
			});
			return;
		}

		// Устанавливаем активный товар только если hitId существует
		this.activeProductIndex.set(index);

		// Проверяем стор: если offers старше 1 часа - перезапросить, иначе показать из стора
		const productId = String(product.id);
		const cachedData = this.offersStore().get(productId);

		if (cachedData) {
			const now = new Date();
			const cacheAge = now.getTime() - cachedData.timestamp.getTime();

			if (cacheAge < this.OFFERS_CACHE_TTL) {
				// Кэш актуален (меньше 1 часа) - показываем из стора
				this.offers.set(cachedData.offers);
				this.loadingOffers.set(false);
				return;
			}
		}

		// Загружаем offers для этого товара (с сохранением в стор)
		this.loadOfferListForProduct(product, index, true);
	}

	/**
	 * Загрузка offerList для выбранного товара
	 * @param product - Товар для загрузки offers
	 * @param index - Индекс товара в selectedProducts
	 * @param saveToStore - Сохранить ли offers в стор (по умолчанию false)
	 */
	loadOfferListForProduct(
		product: ProductOutputExtended,
		index: number,
		saveToStore = false,
	): void {
		if (!product || !product.id) {
			this.offers.set([]);
			return;
		}

		// Получаем сохраненный hitId для этого товара
		const hitId = this.productHitIds().get(index);
		if (!hitId) {
			this.messageService.add({
				severity: 'error',
				summary: 'Ошибка',
				detail: 'Не удалось найти идентификатор поиска товара',
			});
			this.offers.set([]);
			return;
		}

		this.loadingOffers.set(true);

		// Преобразуем productId в строку (OffersService ожидает строку)
		const productId = String(product.id);
		const hitIdStr = String(hitId);
		const basketIdStr = String(PROCENKI_BASKET_ID);

		this.offersService
			.getOffers(productId, hitIdStr, basketIdStr)
			.pipe(takeUntil(this.destroy$))
			.subscribe({
				next: offers => {
					const offersList = offers || [];
					this.offers.set(offersList);
					this.loadingOffers.set(false);

					// Сохраняем в стор если требуется
					if (saveToStore) {
						const currentStore = new Map(this.offersStore());
						currentStore.set(productId, {
							offers: offersList,
							timestamp: new Date(),
						});
						this.offersStore.set(currentStore);
					}
				},
				error: _error => {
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
	 * Очистка offerList для индекса
	 */
	clearOfferListForIndex(index: number): void {
		// Если очищаем активный товар, сбрасываем активность
		if (this.activeProductIndex() === index) {
			this.activeProductIndex.set(null);
			this.offers.set([]);
		}
	}

	/**
	 * Проверка, является ли товар активным
	 */
	isProductActive(index: number): boolean {
		return this.activeProductIndex() === index;
	}

	/**
	 * Получить товары для конкретного select
	 */
	getProductsForSelect(index: number): ProductOutputExtended[] {
		return this.productsForSelects().get(index) || [];
	}

	/**
	 * Получить hitId для предвыбора в select при редактировании
	 * Используется с optionValue="_hitId"
	 */
	getEditingProductHitIdForSelect(index: number): number | null {
		const selectedProduct = this.selectedProducts()[index];
		if (!selectedProduct) return null;

		// Получаем hitId из сохраненного map или ищем в списке опций
		const savedHitId = this.productHitIds().get(index);
		if (savedHitId) {
			return savedHitId;
		}

		// Если hitId не сохранен, ищем товар в списке опций по id и берем его _hitId
		const products = this.getProductsForSelect(index);
		const foundProduct = products.find(p => String(p.id) === String(selectedProduct.id));
		if (foundProduct && foundProduct._hitId) {
			return foundProduct._hitId;
		}

		return null;
	}

	/**
	 * Проверка, находится ли товар в режиме редактирования
	 */
	isProductInEditingMode(index: number): boolean {
		return this.isEditingMode().get(index) === true;
	}

	/**
	 * Получить состояние загрузки для конкретного select
	 */
	isLoadingForSelect(index: number): boolean {
		return this.loadingForSelects().get(index) || false;
	}

	/**
	 * Получить query для конкретного select
	 */
	getSearchQueryForSelect(index: number): string {
		return this.searchQueries().get(index) || '';
	}

	/**
	 * Получить количество для конкретного товара
	 */
	getQuantityForSelect(index: number): number {
		return this.productQuantities().get(index) || 1;
	}

	/**
	 * Обновить количество для конкретного товара
	 */
	async onQuantityChange(quantity: number, index: number): Promise<void> {
		const newQuantity = quantity || 1;
		const currentQuantities = new Map(this.productQuantities());
		currentQuantities.set(index, newQuantity);
		this.productQuantities.set(currentQuantities);

		// Синхронизируем с бекендом если товар сохранен
		const itemId = this.productItemIds().get(index);
		if (itemId) {
			try {
				await this.offerRequestFacade.updateItem(itemId, { quantity: newQuantity });
			} catch {
				this.messageService.add({
					severity: 'error',
					summary: 'Ошибка',
					detail: 'Не удалось обновить количество товара',
				});
			}
		}
	}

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

			// Отправляем через AI сервис
			const _response = await this.offerRequestFacade.sendMessage(
				offerRequestId,
				this.messageText.trim() || undefined,
				file,
			);

			// Очистка формы
			this.messageText = '';
			this.attachedFiles = [];

			// Сообщения уже обновлены через effect в facade
			// Перезагружаем товары (могли быть добавлены через AI)
			const _items = this.offerRequestFacade.items();
			// TODO: Обновить selectedProducts из items

			// Обновляем offers для активного товара
			const activeIndex = this.activeProductIndex();
			if (activeIndex !== null) {
				const index = activeIndex;
				const product = this.selectedProducts()[index];
				if (product) {
					this.loadOfferListForProduct(product, index, true);
				}
			}

			this.messageService.add({
				severity: 'success',
				summary: 'Сообщение отправлено',
				detail: 'AI обработал ваш запрос',
			});
		} catch (error: Any) {
			this.messageService.add({
				severity: 'error',
				summary: 'Ошибка',
				detail: error.message || 'Не удалось отправить сообщение',
			});
		}
	}

	onFileSelectClick(): void {
		// Триггерим клик на скрытом input
		if (this.fileInput?.nativeElement) {
			this.fileInput.nativeElement.click();
		}
	}

	onFileSelect(event: Any): void {
		const files = event.target?.files || event.files || [];
		const fileArray = Array.isArray(files) ? files : Array.from(files);
		this.attachedFiles = [...this.attachedFiles, ...fileArray];
	}

	onAudioRecorded(audioFile: File): void {
		this.attachedFiles = [audioFile];
		this.messageService.add({
			severity: 'info',
			summary: 'Аудио записано',
			detail: 'Голосовое сообщение готово к отправке',
		});
	}

	onEnterKey(event: KeyboardEvent): void {
		if (event.key === 'Enter' && !event.shiftKey) {
			event.preventDefault();
			this.onSendMessage();
		}
	}

	onFileRemove(file: File): void {
		this.attachedFiles = this.attachedFiles.filter(f => f !== file);
	}

	getProductLabel(product: ProductOutputExtended): string {
		if (!product) return '';
		const brand = product.brand?.name || '';
		const oem = product.oem || '';
		const name = product.name || '';
		return `${brand} ${oem} ${name}`.trim();
	}

	trackByIndex(index: number): number {
		return index;
	}

	trackByOfferId(index: number, offer: OfferCalculated): number | string {
		return offer.id;
	}

	/**
	 * Получить stockType для товара из временного поля _stockType
	 */
	getProductStockType(product: ProductOutputExtended): StockType | null | undefined {
		return product._stockType as StockType | null | undefined;
	}

	/**
	 * Получить товары из корзины для конкретного товара по hitId
	 * Использует hitId как точный источник соответствия между товаром в списке и товарами в корзине
	 */
	getBasketItemsForProduct(index: number): OfferCalculated[] {
		// Получаем hitId для товара по индексу
		const hitId = this.productHitIds().get(index);
		if (!hitId) return [];

		// Ищем товары в корзине по hitId из basketItem (точное соответствие)
		return this.basketOffers().filter(offer => {
			// Используем type assertion, так как hitId добавлен в backend, но GraphQL схема еще не перегенерирована
			const basketItemHitId = (offer.basketItem as Any)?.hitId;
			return basketItemHitId === hitId && offer.basketItem; // Только товары с basketItem (добавленные в корзину)
		});
	}

	/**
	 * Переключить состояние аккордиона с товарами из корзины для конкретного товара
	 */
	toggleBasketItemsAccordion(index: number): void {
		const currentMap = new Map(this.basketItemsExpanded());
		const currentValue = currentMap.get(index) || false;
		currentMap.set(index, !currentValue);
		this.basketItemsExpanded.set(currentMap);
	}

	/**
	 * Проверить, открыт ли аккордион с товарами из корзины для конкретного товара
	 */
	isBasketItemsExpanded(index: number): boolean {
		return this.basketItemsExpanded().get(index) || false;
	}
}
