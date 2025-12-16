import {
	ChangeDetectionStrategy,
	Component,
	computed,
	Input,
	QueryList,
	signal,
	ViewChildren,
} from '@angular/core';
import { NgForOf, NgIf } from '@angular/common';
import { OfferCalculated, ProductOffer } from '@common/back-gql/graphql';
import { LoadingSpinnerComponent } from '@ui/components/loading-spinner/loading-spinner.component';
import { OfferItemComponent } from './item/offer-item.component';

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
	styleUrl: './offers-list.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class OffersListComponent {
	// Входные параметры как сигналы
	private inputOffers = signal<OfferCalculated[]>([]);
	public enableReactiveSync = signal<boolean>(false);

	/** Состояние видимости для каждой группы отдельно */
	public expandedGroups = signal<Map<number, boolean>>(new Map());

	// Сигналы для реактивных данных
	// public productOfferData = this.localStorageSyncService.getProductOffer();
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
				// Приоритет 1: срок доставки (0 — всегда первый, затем меньше = лучше)
				const rawSrokA = a.delivery?.srok;
				const rawSrokB = b.delivery?.srok;
				if (rawSrokA === 0 && rawSrokB !== 0) return -1;
				if (rawSrokB === 0 && rawSrokA !== 0) return 1;
				const srokA = rawSrokA ?? Number.MAX_SAFE_INTEGER;
				const srokB = rawSrokB ?? Number.MAX_SAFE_INTEGER;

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

			// Приоритет 1: срок доставки лучшего предложения (0 — всегда первый)
			const rawSrokA = bestOfferA.delivery?.srok;
			const rawSrokB = bestOfferB.delivery?.srok;
			if (rawSrokA === 0 && rawSrokB !== 0) return -1;
			if (rawSrokB === 0 && rawSrokA !== 0) return 1;
			const srokA = rawSrokA ?? Number.MAX_SAFE_INTEGER;
			const srokB = rawSrokB ?? Number.MAX_SAFE_INTEGER;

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

	/**
	 * Стабильный ключ для групп по productId, чтобы Angular не пересоздавал DOM группы
	 * при изменении её содержимого.
	 */
	trackByGroup = (_: number, group: { productId: number }) => group.productId;

	/**
	 * Стабильный ключ для офферов. Привязка view к offer.id предотвращает перенос
	 * локальных стилей/состояний между карточками при обновлениях списка.
	 * Если id отсутствует — используем индекс как фоллбек (избегать в динамических списках).
	 */
	trackByOfferId = (_: number, offer: { id?: number | string }) => offer?.id ?? _;

	// Setters для Input properties
	@Input()
	set offers(value: OfferCalculated[]) {
		this.inputOffers.set(value || []);
	}

	@Input()
	set enableReactiveSyncInput(value: boolean) {
		this.enableReactiveSync.set(value || false);
	}

	/**
	 * Опциональный ID корзины для переопределения активной корзины при добавлении товаров.
	 * Если не указан, компоненты используют активную корзину из session/localStorage.
	 * Используется для специальных случаев, когда нужно работать с конкретной корзиной
	 * независимо от активной корзины пользователя (например, компонент проценки).
	 */
	private basketIdOverride = signal<number | null>(null);

	@Input()
	set basketId(value: number | null | undefined) {
		this.basketIdOverride.set(value ?? null);
	}

	get basketId(): number | null {
		return this.basketIdOverride();
	}

	/**
	 * Опциональный hitId для использования при добавлении товаров в корзину.
	 * Если не указан, используется значение по умолчанию (0).
	 * Передается из родительского компонента для корректной работы с корзиной.
	 */
	private hitIdOverride = signal<number | null>(null);

	@Input()
	set hitId(value: number | null | undefined) {
		this.hitIdOverride.set(value ?? null);
	}

	get hitId(): number | null {
		return this.hitIdOverride();
	}

	/** Включить ли функциональность изменения состояния после добавления товара в корзину */
	// @Input() enableAddedState = false;

	// Ссылки на компоненты OfferItem для принудительной синхронизации
	@ViewChildren(OfferItemComponent) offerItems!: QueryList<OfferItemComponent>;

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
