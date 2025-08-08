import {
	ChangeDetectionStrategy,
	Component,
	computed,
	effect,
	inject,
	Input,
	signal,
	ViewChildren,
	QueryList,
} from '@angular/core';
import { NgForOf, NgIf } from '@angular/common';
import { LocalStorageSyncService } from '../../../core/services/local-storage-sync.service';
import { OffersService } from '../../../pages/site/offers-page/offers.service';
import { ProductOffer, OfferCalculated } from '@common/back-gql/graphql';
import { LoadingSpinnerComponent } from '@ui/components/loading-spinner/loading-spinner.component';
import { OfferItemComponent } from './item/offer-item.component';

// Интерфейс для группировки предложений (используется только в комментариях)
// interface OfferGroup {
// 	productId: number;
// 	offers: OfferCalculated[];
// }

/**
 * Компонент отображения списка предложений с поддержкой реактивного обновления
 *
 * Режимы работы:
 * 1. Обычный режим: <ets-offers-list [offers]="data"></ets-offers-list>
 * 2. Реактивный режим: <ets-offers-list [enableReactiveSyncInput]="true"></ets-offers-list>
 *
 * В реактивном режиме компонент автоматически загружает данные при изменении
 * productOffer в localStorage через LocalStorageSyncService.
 */

/**
 * Модель предложения для правой панели
 */

@Component({
	selector: 'ets-offers-list',
	imports: [NgForOf, NgIf, LoadingSpinnerComponent, OfferItemComponent],
	templateUrl: './offers-list.component.html',
	styleUrl: './offers-list.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class OffersListComponent {
	private localStorageSyncService = inject(LocalStorageSyncService);
	private offersService = inject(OffersService);

	// Входные параметры как сигналы
	private inputOffers = signal<OfferCalculated[]>([]);
	public enableReactiveSync = signal<boolean>(false);

	/** Состояние видимости для каждой группы отдельно */
	public expandedGroups = signal<Map<number, boolean>>(new Map());

	// Сигналы для реактивных данных
	public productOfferData = this.localStorageSyncService.getProductOffer();
	public loadedProductOffer = signal<ProductOffer | null>(null);

	// Состояние загрузки
	public isLoading = signal<boolean>(false);

	// Кэш для избежания повторных запросов
	private lastRequestKey = signal<string>('');

	// Computed для получения текущих предложений с мемоизацией
	public currentOffers = computed(() => {
		if (this.enableReactiveSync()) {
			// В реактивном режиме используем загруженные данные
			const productOffer = this.loadedProductOffer();
			if (!productOffer?.offers) {
				return [];
			}
			return productOffer.offers;
		} else {
			// В обычном режиме используем входные данные
			return this.inputOffers();
		}
	});

	// Computed для группировки предложений по productId
	public groupedOffers = computed(() => {
		const offers = this.currentOffers();

		const groups: Record<number, OfferCalculated[]> = {};

		offers.forEach(offer => {
			const productId = offer.productId;
			if (!groups[productId]) {
				groups[productId] = [];
			}
			groups[productId].push(offer);
		});

		// Сортируем предложения внутри каждой группы
		Object.values(groups).forEach(groupOffers => {
			groupOffers.sort((a, b) => {
				// Приоритет 1: срок доставки (меньше = лучше)
				const srokA = a.delivery?.srok || Number.MAX_SAFE_INTEGER;
				const srokB = b.delivery?.srok || Number.MAX_SAFE_INTEGER;

				if (srokA !== srokB) {
					return srokA - srokB;
				}

				// Приоритет 2: цена (меньше = лучше)
				const priceA = a.prices?.price || Number.MAX_SAFE_INTEGER;
				const priceB = b.prices?.price || Number.MAX_SAFE_INTEGER;

				return priceA - priceB;
			});
		});

		const result = Object.entries(groups).map(([productId, offers]) => ({
			productId: parseInt(productId),
			offers,
		}));

		// Сортируем группы по лучшему предложению в группе
		result.sort((a, b) => {
			const bestOfferA = a.offers[0]; // Первое предложение уже отсортировано как лучшее
			const bestOfferB = b.offers[0];

			// Приоритет 1: срок доставки лучшего предложения
			const srokA = bestOfferA.delivery?.srok || Number.MAX_SAFE_INTEGER;
			const srokB = bestOfferB.delivery?.srok || Number.MAX_SAFE_INTEGER;

			if (srokA !== srokB) {
				return srokA - srokB;
			}

			// Приоритет 2: цена лучшего предложения
			const priceA = bestOfferA.prices?.price || Number.MAX_SAFE_INTEGER;
			const priceB = bestOfferB.prices?.price || Number.MAX_SAFE_INTEGER;

			return priceA - priceB;
		});

		return result;
	});

	// Computed для групп с видимыми предложениями
	public visibleGroups = computed(() => {
		const groups = this.groupedOffers();
		const expandedGroupsMap = this.expandedGroups();

		return groups.map(group => {
			const isExpanded = expandedGroupsMap.get(group.productId) || false;
			return {
				...group,
				offers: isExpanded ? group.offers : group.offers.slice(0, 1),
				isExpanded,
			};
		});
	});

	// Computed для количества скрытых предложений в каждой группе
	public getHiddenOffersCount = (productId: number): number => {
		const group = this.groupedOffers().find(g => g.productId === productId);
		if (!group) return 0;
		return Math.max(0, group.offers.length - 1);
	};

	// Computed для проверки, есть ли скрытые предложения в группе
	public hasHiddenOffersInGroup = (productId: number): boolean => {
		return this.getHiddenOffersCount(productId) > 0;
	};

	// Computed для подсчета видимых предложений
	public visibleOffersCount = computed(() => {
		return this.visibleGroups().reduce((sum, group) => sum + group.offers.length, 0);
	});

	// Метод для получения общего количества предложений в группе
	public getTotalOffersInGroup(productId: number): number {
		const group = this.groupedOffers().find(g => g.productId === productId);
		return group?.offers.length || 0;
	}

	// Setters для Input properties
	@Input()
	set offers(value: OfferCalculated[]) {
		this.inputOffers.set(value || []);
	}

	@Input()
	set enableReactiveSyncInput(value: boolean) {
		this.enableReactiveSync.set(value || false);
	}

	/** Включить ли функциональность изменения состояния после добавления товара в корзину */
	// @Input() enableAddedState = false;

	// Ссылки на компоненты OfferItem для принудительной синхронизации
	@ViewChildren(OfferItemComponent) offerItems!: QueryList<OfferItemComponent>;

	constructor() {
		// Основной эффект для загрузки данных при изменении productData
		effect(() => {
			if (!this.enableReactiveSync()) {
				return;
			}

			const productData = this.productOfferData();
			const currentRequestKey = this.lastRequestKey();

			if (productData && productData.productId && productData.hitId) {
				// Создаем ключ для кэширования
				const requestKey = `${productData.productId}-${productData.hitId}-${productData.basketId || ''}`;

				// Проверяем, не делали ли мы уже такой запрос
				if (currentRequestKey !== requestKey) {
					// Очищаем предыдущие данные и показываем loader
					this.loadedProductOffer.set(null);
					this.isLoading.set(true);
					this.lastRequestKey.set(requestKey);

					this.loadProductOfferData(
						productData.productId.toString(),
						productData.hitId.toString(),
						productData.basketId?.toString() || '',
					);
				}
			} else {
				this.loadedProductOffer.set(null);
				this.isLoading.set(false);
				this.lastRequestKey.set('');
			}
		});

		// Убираем дополнительный эффект, который вызывает циклы
		// Основной эффект уже обрабатывает все изменения
	}

	/** Загружает данные предложений из API */
	private loadProductOfferData(productId: string, hitId: string, basketId: string): void {
		this.offersService.getProductOfferList(productId, hitId, basketId).subscribe({
			next: (productOffer: ProductOffer) => {
				this.loadedProductOffer.set(productOffer);
				this.isLoading.set(false);
			},
			error: () => {
				this.loadedProductOffer.set(null);
				this.isLoading.set(false);
			},
		});
	}

	/** Возвращает логотип бренда */
	public getBrandLogo(brand: string): string {
		const brandLogos: Record<string, string> = {
			ZF: 'logo-zf.svg',
			SACHS: 'logo-sachs.svg',
			LEMFORDER: 'logo-lemforder.svg',
			BOSCH: 'logo-bosch.svg',
			CONTINENTAL: 'logo-continental.svg',
		};
		return brandLogos[brand?.toUpperCase()] || 'mock.svg';
	}

	/** Парсит вес из строки в число */
	private parseWeight(weight: string | number | null | undefined): number {
		if (typeof weight === 'number') return weight;
		if (typeof weight === 'string') {
			const parsed = parseFloat(weight.replace(',', '.'));
			return isNaN(parsed) ? 0 : parsed;
		}
		return 0;
	}

	/** Переключает отображение предложений в конкретной группе */
	public toggleGroupExpanded(productId: number): void {
		const currentMap = this.expandedGroups();
		const currentValue = currentMap.get(productId) || false;
		const newValue = !currentValue;

		const newMap = new Map(currentMap);
		newMap.set(productId, newValue);
		this.expandedGroups.set(newMap);
	}
}
