import {
	ChangeDetectionStrategy,
	Component,
	Input,
	computed,
	effect,
	inject,
	OnInit,
	signal,
	PLATFORM_ID,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { TabsComponent } from '@ui/components/tabs/tabs.component';
import { OffersListComponent } from '../../../shared/components/offers-list/offers-list.component';
import { OffersLeftPanelComponent } from './offers-left-panel/offers-left-panel.component';
import { CustomScrollComponent } from '@ui/components/custom-scroll/custom-scroll.component';
import { SelectButtonModule } from 'primeng/selectbutton';
import { OffersStore } from '../../../shared/signal-store/offers.signal-store';
import { OffersOnlyStore } from '../../../shared/signal-store/offers-only.signal-store';
import { TabData, TabsService } from './services/tabs.service';
import type { CatalogLevelOutput, CatalogProductOutput } from '@common/back-gql/graphql';
import { OfferCalculated, ProductOffer } from '@common/back-gql/graphql';
import { Observable } from 'rxjs';
import {
	LocalStorageSyncService,
	ProductOfferData,
} from '../../../core/services/local-storage-sync.service';
import { BasketStore } from '../../../shared/store/basket-store.store';
import { NotificationToastService } from '@shared/services/notification-toast.service';
import { BootstrapService } from '../../../core/services/bootstrap.service';
import { GetDataFromUrlService } from '../../../shared/components/header/services/get-data-from-url.service';
import type { TreeNode } from 'primeng/api';
import { NodeService } from './services/node.service';
import { CatalogFacade } from '../../../shared/facades/catalog.facade';
import { CatalogProductsStore } from '../../../shared/signal-store/catalog-products.signal-store';
import { CatalogTreeComponent } from '../../../shared/modules/catalog-tree/catalog-tree.component';
import { TreeParams } from '../../../shared/services/tree.service';
import { OffersService } from './services/offers.service';
import { LoggerService } from '../../../core/services/logger.service';

@Component({
	selector: 'ets-offers-page',
	imports: [
		CommonModule,
		FormsModule,
		TabsComponent,
		OffersListComponent,
		OffersLeftPanelComponent,
		CustomScrollComponent,
		SelectButtonModule,
		CatalogTreeComponent,
	],
	templateUrl: './offers-page.component.html',
	styleUrl: './offers-page.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class OffersPageComponent implements OnInit {
	@Input() stateOptions: { label: string; value: string }[] = [];
	@Input() stateValue = 'off';

	files!: TreeNode[];

	// ===== Services =====
	private readonly platformId = inject(PLATFORM_ID);
	private readonly offersStore = inject(OffersStore);
	private readonly offersOnlyStore = inject(OffersOnlyStore);
	private readonly tabsService = inject(TabsService);
	private readonly localStorageSyncService = inject(LocalStorageSyncService);
	private readonly basketStore = inject(BasketStore);
	private readonly notificationToastService = inject(NotificationToastService);
	private readonly getDataFromUrlService = inject(GetDataFromUrlService);
	private readonly catalog = inject(CatalogFacade);
	private readonly bootstrapService = inject(BootstrapService);
	private readonly nodeService = inject(NodeService);
	private readonly offersService = inject(OffersService);

	// ===== Data state =====
	public productOffer$: Observable<ProductOffer> | null = null;
	public productOfferData = signal<ProductOfferData | null>(null);
	private readonly treeLimit = 1000;
	private lastTreeLoadKey: string | null = null;

	// Единый сигнал представления предложений из store
	public offersSig = computed(() => {
		// это сигнал для левой панели в ней нужно передавать все данные, не только offers
		const productOffersData = this.offersStore.productOffer();
		return {
			productOffer: productOffersData,
			offers: productOffersData?.offers ?? [],
			images: productOffersData?.images ?? [],
			kits: productOffersData?.kits ?? [],
			product: productOffersData?.product ?? null,
		};
	});

	// Оптимизированный сигнал только для offers (без kits, images и т.д.)
	public offersOnlySig = computed(() => {
		const offersData = this.offersOnlyStore.offers();
		return {
			offers: offersData,
			hasOffers: offersData.length > 0,
			offersCount: offersData.length,
		};
	});

	public dataFromUrl = computed(() => this.getDataFromUrlService.getPathSegments());
	public clickedOem = signal<string | null>(null);

	// Сигналы для активной карточки и открытого меню (используются каталог-продуктами)
	public activeCardId = signal<number | null>(null);
	public menuOpenForId = signal<number | null>(null);
	private currentHitId: number | null = null;

	error = signal<string | null>(null);

	private readonly catalogProducts = inject(CatalogProductsStore);
	/** Текущий список продуктов выбранного уровня каталога */
	public dataCatalog = computed<CatalogProductOutput[]>(() => this.catalogProducts.products());
	public catalogLevels = this.catalog.levels;
	public catalogLoading = this.catalog.loading;
	public catalogError = this.catalog.error;

	// Преобразование catalogLevels -> TreeNode[] для p-tree
	private buildTree(levels: CatalogLevelOutput[]): TreeNode[] {
		if (!Array.isArray(levels) || levels.length === 0) return [];
		const byParent = new Map<number | null, CatalogLevelOutput[]>();
		const idSet = new Set<number>(levels.map(l => l.id as number));
		for (const item of levels) {
			const pid = (item.parentId as number | null) ?? null;
			let list = byParent.get(pid);
			if (!list) {
				list = [];
				byParent.set(pid, list);
			}
			list.push(item);
		}
		const toNode = (item: CatalogLevelOutput): TreeNode => ({
			key: String(item.id),
			label: item.name ?? '',
			data: item,
			leaf: item.hasChild === false || !byParent.get(item.id)?.length,
			children: (byParent.get(item.id) ?? []).map(toNode),
		});
		// Корни: те, у кого parentId отсутствует или нет родителя в наборе id
		const roots = levels.filter(x => !x.parentId || !idSet.has(x.parentId as number));
		return roots.map(toNode);
	}

	public catalogTree = computed<TreeNode[]>(() => this.buildTree(this.catalogLevels() ?? []));

	public tabsData: TabData[] = [
		{
			title: 'Предложения',
			content: 'Демо-контент для вкладки "Предложения".',
			mainImage: {
				src: 'https://via.placeholder.com/300x200?text=Main+Image',
				description: '1316202025 ZF Вал первичный 57 Т.',
			},
			gallery: [
				'https://via.placeholder.com/60x60?text=1',
				'https://via.placeholder.com/60x60?text=2',
				'https://via.placeholder.com/60x60?text=3',
				'https://via.placeholder.com/60x60?text=4',
				'https://via.placeholder.com/60x60?text=5',
				'https://via.placeholder.com/60x60?text=6',
				'https://via.placeholder.com/60x60?text=7',
				'https://via.placeholder.com/60x60?text=8',
			],
			kits: [],
			kitsList: [],
			offers: [],
		},
		{
			title: 'Каталоги',
			content: 'Демо-контент для вкладки "Каталоги".',
		},
		{
			title: 'Тех.инфо',
			content: 'Демо-контент для вкладки "Тех.инфо".',
		},
		{
			title: 'Спрос',
			content: 'Демо-контент для вкладки "Спрос".',
		},
	];
	public showLeftPanelMobile = false;

	// Проксируем ProductOffer из store для шаблона
	public productOfferView = computed(() => this.offersStore.productOffer());
	private logger = inject(LoggerService);

	constructor() {
		// Подписка на store: обновляем вкладки при изменении productOffer
		effect(() => {
			const productOffersData = this.offersStore.productOffer();
			if (!productOffersData) return;
			this.error.set(null);
			this.updateTabsWithRealData(productOffersData);
		});

		// Подписка на ошибки store
		effect(() => {
			const error = this.offersStore.error();
			if (error) {
				// Показываем тост только в браузере
				if (isPlatformBrowser(this.platformId)) {
					this.notificationToastService.addToast(error, 'error');
				}
			}
		});

		// Загружаем дерево каталога при появлении данных о последнем запросе
		effect(() => {
			const lastRequest = this.offersStore.lastRequest();
			if (!lastRequest) {
				this.lastTreeLoadKey = null;
				return;
			}

			this.offersService.getProductsCrosses(lastRequest.productId).subscribe({
				next: options => {
					this.stateOptions = options; // перезаписываем Input
				},
				error: err => {
					this.logger.error('Failed to load crosses', err);
				},
			});

			this.loadCatalogTree({
				limit: this.treeLimit,
				hitId: lastRequest.hitId ? Number(lastRequest.hitId) : null,
				productId: lastRequest.productId ?? null,
			});
		});
	}

	ngOnInit(): void {
		// Операции с localStorage только в браузере
		if (isPlatformBrowser(this.platformId)) {
			this.onCatalogNodeClick();

			// Загружаем дерево файлов (моки) для p-tree независимо от наличия OEM
			this.nodeService.getFiles().then(data => (this.files = data));
		}

		// Загрузка offers только когда bootstrap готов (account + basket доступны)
		const oemCode = this.getDataFromUrlService.extractFromUrl(/\/offers\/[^/]+\/([^/#?]+)/, 1);
		if (oemCode) {
			if (this.bootstrapService.ready()) {
				// Данные уже готовы — грузим сразу
				this.offersStore.searchByOem(oemCode);
				this.offersOnlyStore.searchByOem(oemCode);
			} else {
				// Ждём ready — используем effect
				effect(() => {
					if (this.bootstrapService.ready()) {
						this.offersStore.searchByOem(oemCode);
						this.offersOnlyStore.searchByOem(oemCode);
					}
				});
			}
			return;
		}

		// Если нет OEM в URL — показать тост только в браузере
		if (isPlatformBrowser(this.platformId)) {
			this.showSearchRequiredToast();
		}
	}

	/**
	 * Показывает toast о необходимости выполнить поиск
	 */
	private showSearchRequiredToast(): void {
		this.notificationToastService.addToast(
			'Необходимо выполнить поиск продукта для просмотра предложений',
			'warning',
		);
	}

	/** Переключает состояние левой панели на мобильной версии */
	public toggleLeftPanelMobile(): void {
		this.showLeftPanelMobile = !this.showLeftPanelMobile;
	}

	/** Обработчик смены таба */
	public onTabChange(_event: string): void {
		// Обработка смены таба
	}

	// TrackBy функция для оптимизации *ngFor
	public trackByOfferId(index: number, offer: OfferCalculated): number {
		return offer?.id || index;
	}

	// TrackBy для продуктов каталога в правой панели
	public trackByCatalogProductId(index: number, item: CatalogProductOutput): number {
		return (item?.id as number) || index;
	}

	// Обновляет табы реальными данными из productOffer
	private updateTabsWithRealData(productOffer: ProductOffer): void {
		this.tabsData = this.tabsService.updateTabsData(this.tabsData, productOffer);
	}

	// Обработчик выбора продукта из поиска (для использования в других компонентах)
	public onProductSelected(event: { productId?: number | null; hitId?: number | null }): void {
		if (event.productId != null && event.hitId != null) {
			this.offersStore.loadByIds(String(event.productId), String(event.hitId));
		}

		this.loadCatalogTree({
			limit: this.treeLimit,
			productId: event.productId != null ? String(event.productId) : null,
			hitId: event.hitId != null ? Number(event.hitId) : null,
		});
	}

	// Публичные методы для обновления из других компонентов
	public refreshOffers(): void {
		this.offersStore.refresh();
	}

	public searchByOem(oem: string): void {
		this.offersStore.searchByOem(oem);
	}

	public onOemClicked(oem: string): void {
		this.clickedOem.set(oem);
	}

	public onBreadcrumbRootClick(): void {
		const originalOem = this.dataFromUrl()[2];
		if (originalOem) {
			this.clickedOem.set(null);
			this.offersOnlyStore.searchByOem(originalOem);
		}
	}

	// Управление активной карточкой и меню из дочернего компонента
	public toggleActiveCard(id: number | string): void {
		const num = typeof id === 'string' ? Number(id) : id;
		if (!Number.isFinite(num)) return;
		this.activeCardId.set(this.activeCardId() === num ? null : (num as number));
	}

	public toggleMenu(id: number | string, event?: Event | null): void {
		if (event) event.stopPropagation();
		const num = typeof id === 'string' ? Number(id) : id;
		if (!Number.isFinite(num)) return;
		this.menuOpenForId.set(this.menuOpenForId() === num ? null : (num as number));
	}

	public closeMenu(event?: Event | null): void {
		if (event) event.stopPropagation();
		this.menuOpenForId.set(null);
	}

	/**
	 * Обработчик клика по узлу дерева: триггерит загрузку продуктов в стор по id уровня каталога.
	 * Однонаправленный поток: (UI клик) -> loadFor -> store.products() -> UI читает через dataCatalog().
	 */
	public onCatalogNodeClick(id: number | string | null = 6290197): void {
		if (id === null || id === undefined) return;
		const numericId = typeof id === 'string' ? Number(id) : (id as number);
		if (!Number.isFinite(numericId)) return;
		// Используем сохраненный hitId при загрузке продуктов
		this.catalogProducts.loadFor(numericId, { hitId: this.currentHitId, networkOnly: false });
	}

	private loadCatalogTree(params: TreeParams): void {
		const limit = params.limit ?? this.treeLimit;
		let hitId: number | null = null;
		if (params.hitId !== null && params.hitId !== undefined) {
			const parsed = Number(params.hitId);
			hitId = Number.isFinite(parsed) ? parsed : null;
		}
		const productId =
			params.productId !== null &&
			params.productId !== undefined &&
			String(params.productId).trim() !== ''
				? String(params.productId)
				: null;

		if (hitId === null && !productId) {
			return;
		}

		const key = `${hitId ?? ''}|${productId ?? ''}|${limit ?? ''}`;
		if (this.lastTreeLoadKey === key) {
			return;
		}
		this.lastTreeLoadKey = key;

		// Сохраняем hitId для использования при загрузке продуктов
		this.currentHitId = hitId;

		this.catalog.loadTree({
			limit,
			hitId,
			productId,
		});
	}
}
