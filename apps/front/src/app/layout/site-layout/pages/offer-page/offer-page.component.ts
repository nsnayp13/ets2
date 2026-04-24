import { Component, OnInit, inject, DestroyRef, computed, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
	Kit,
	KitWithQnt,
	OfferCalculated,
	StockType,
} from '../../../../../../../common/back-gql/graphql';
import { DrawerModule } from 'primeng/drawer';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { SkeletonModule } from 'primeng/skeleton';
import { ProductOfferStore } from './stores/product-offer.store';
import { AccountStore, BasketStore } from '../..';
import {
	OfferOffersPanelComponent,
	type KitBadgeFlags,
} from './offer-offers-panel/offer-offers-panel.component';
import { OfferKitsPanelComponent } from './offer-kits-panel/offer-kits-panel.component';
import { OfferAssociatedPanelComponent } from './offer-associated-panel/offer-associated-panel.component';
import { OfferComplexReplacesPanelComponent } from './offer-complex-replaces-panel/offer-complex-replaces-panel.component';
import { OfferAlternativesPanelComponent } from './offer-alternatives-panel/offer-alternatives-panel.component';
import type { ProductClickPayload } from './offer-associated-panel/offer-associated-panel.component';
import { CatalogTreeComponent } from '../../../../shared/modules/catalog-tree/catalog-tree.component';
import { CatalogFacade } from '../../../../shared/facades/catalog.facade';
import { CatalogProductsStore } from '../../../../shared/signal-store/catalog-products.signal-store';
import { OfferPageFilterStorageService } from './offer-page-filter-storage.service';
import { Fancybox } from '@fancyapps/ui';

/**
 * Offer Page — страница товара с офферами.
 *
 * Layout:
 * - Сверху: фото + информация о товаре
 * - Слева: комплекты (kits)
 * - Справа: предложения (offers)
 *
 * При клике на kit — offers перезагружаются по kit.id (offersCalculated).
 */
@Component({
	selector: 'ets-offer-page',
	standalone: true,
	imports: [
		CommonModule,
		DrawerModule,
		DialogModule,
		ButtonModule,
		SkeletonModule,
		OfferOffersPanelComponent,
		OfferKitsPanelComponent,
		OfferAssociatedPanelComponent,
		OfferComplexReplacesPanelComponent,
		OfferAlternativesPanelComponent,
		CatalogTreeComponent,
	],
	providers: [ProductOfferStore],
	styles: [
		`
			:host h1,
			:host h2,
			:host h3,
			:host h4 {
				font-family: 'Exo 2', sans-serif;
			}
		`,
	],
	template: `
		<div class="max-w-7xl mx-auto py-10">
			@if (store.loading()) {
				<!-- Скелетон всей страницы оффера -->
				<div class="flex flex-col md:flex-row md:items-stretch gap-6">
					<!-- Левая колонка: заголовок, фото, кнопка, блоки -->
					<div class="hidden md:flex w-64 shrink-0 flex-col gap-4">
						<div class="min-w-0">
							<p-skeleton width="85%" height="1.5rem" class="mb-2" />
							<p-skeleton
								width="3.5rem"
								height="0.25rem"
								borderRadius="9999px"
								class="mb-4"
							/>
						</div>
						<div class="w-full aspect-square rounded-xl overflow-hidden bg-gray-100">
							<p-skeleton width="100%" height="100%" borderRadius="0" />
						</div>
						<div class="flex gap-1.5">
							@for (t of [1, 2, 3, 4]; track $index) {
								<p-skeleton
									shape="square"
									width="2.75rem"
									height="2.75rem"
									borderRadius="0.5rem"
								/>
							}
						</div>
						<p-skeleton width="100%" height="2.25rem" borderRadius="0.5rem" />
						@for (block of [1, 2, 3]; track $index) {
							<div class="rounded-xl border border-gray-200 p-4 space-y-2">
								<p-skeleton width="60%" height="1rem" />
								<p-skeleton width="100%" height="0.875rem" />
								<p-skeleton width="90%" height="0.875rem" />
							</div>
						}
					</div>
					<!-- Правая панель: заголовок + таблица офферов -->
					<div
						class="flex min-h-0 min-w-0 flex-1 flex-col bg-white rounded-2xl px-0 py-4 md:p-4 shadow-xl"
					>
						<div
							class="flex flex-col md:flex-row md:items-center gap-3 mb-3 px-2 md:px-0"
						>
							<div class="flex items-center gap-3 min-w-0">
								<p-skeleton width="5rem" height="2rem" borderRadius="0.375rem" />
								<div class="flex flex-col gap-1">
									<p-skeleton width="10rem" height="1.125rem" />
									<p-skeleton width="8rem" height="0.875rem" />
								</div>
							</div>
							<div class="flex flex-wrap items-center gap-3">
								<p-skeleton shape="circle" size="2.25rem" />
								<p-skeleton width="6rem" height="1.25rem" borderRadius="0.375rem" />
							</div>
						</div>
						<div class="flex flex-col gap-0">
							@for (g of [1, 2, 3]; track g) {
								<div
									class="relative border-b border-gray-200 bg-white overflow-visible px-2 md:px-0 pb-4"
								>
									<div
										class="flex items-center gap-2 md:gap-4 px-0 py-4 md:px-4 text-sm rounded-t-lg"
										style="background: linear-gradient(180deg, #f8fafdd1, transparent);"
									>
										<p-skeleton shape="circle" size="1.75rem" />
										<div class="min-w-0 shrink flex-1 flex flex-col gap-1">
											<p-skeleton width="100%" height="0.875rem" />
											<p-skeleton width="100%" height="0.75rem" />
										</div>
										<p-skeleton shape="circle" size="1.75rem" />
										<p-skeleton shape="circle" size="1.75rem" />
									</div>
									@for (r of [1, 2]; track r) {
										<div
											class="flex items-center w-full gap-2 px-0 py-1 md:gap-4 md:px-4"
										>
											<div class="hidden md:block w-10 shrink-0"></div>
											<div
												class="flex flex-col gap-0.5 flex-1 min-w-0 md:contents md:flex-initial"
											>
												<p-skeleton
													width="100%"
													height="0.875rem"
													class="md:flex-[0_0_14%]"
												/>
												<p-skeleton
													width="100%"
													height="0.75rem"
													class="max-md:hidden"
												/>
												<div
													class="flex justify-start md:justify-end shrink-0 w-full md:w-[6rem]"
												>
													<p-skeleton
														width="100%"
														height="1.5rem"
														borderRadius="0.5rem"
													/>
												</div>
											</div>
											<p-skeleton
												width="5.5rem"
												height="0.875rem"
												class="shrink-0"
											/>
											<p-skeleton
												width="8rem"
												height="2rem"
												borderRadius="0.375rem"
												class="shrink-0"
											/>
										</div>
									}
								</div>
							}
						</div>
					</div>
				</div>
			} @else if (store.error()) {
				<div class="px-4 py-3 bg-red-50 rounded-lg text-red-800 mb-4">
					{{ store.error() }}
				</div>
			} @else if (store.isReady()) {
				<!-- Основной layout: слева фото + комплекты (скрыто на мобильной), справа offers на всю ширину -->
				<div class="flex flex-col md:flex-row md:items-stretch gap-6">
					<!-- Левая колонка: заголовок + фото + комплекты — скрыта на мобильной -->
					<div class="hidden md:flex w-64 shrink-0 flex-col gap-4">
						<!-- Заголовок товара в стиле «Комплекты» -->
						<div class="min-w-0">
							<h3 class="text-xl font-black tracking-tight text-[#22262d] ">
								{{ store.product()?.brand }} {{ store.product()?.oem }}
								{{ store.product()?.name }}
							</h3>
							<div class="mt-3 h-1 w-14 rounded-full bg-[#e30613] mb-4"></div>
						</div>
						@if (store.images().length > 0) {
							<div class="flex flex-col gap-2">
								<!-- Главное фото (клик — открыть галерею в Fancybox), снизу оверлей с брендом и артикулом -->
								<button
									type="button"
									class="relative w-full aspect-square rounded-xl border border-gray-200 overflow-hidden bg-gray-50 cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#e30613] block"
									(click)="openProductGallery(selectedImageIndex())"
								>
									<img
										[src]="
											getProductImageUrl(
												store.images()[selectedImageIndex()]?.path ?? ''
											)
										"
										[alt]="store.product()?.name"
										class="w-full h-full object-cover"
									/>
									<div
										class="absolute inset-x-0 bottom-0 pt-8 pb-2 px-3 text-left"
										style="background: linear-gradient(to top,#fff 0%, transparent 100%);"
									>
										<span
											class="text-sm text-black drop-shadow-sm truncate block"
										>
											Фото {{ selectedImageBrandOem() }}
										</span>
									</div>
								</button>
								<!-- Миниатюры: максимум 4, остальные — через Fancybox -->
								<div class="flex justify-between flex-wrap gap-1 items-center">
									@for (
										img of visibleThumbnails();
										track img.id;
										let i = $index
									) {
										<button
											type="button"
											class="shrink-0 w-11 h-11 rounded-lg border overflow-hidden transition-colors cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#e30613]"
											[ngClass]="
												selectedImageIndex() === i
													? 'border-[#e30613]'
													: 'border-gray-200'
											"
											(click)="selectedImageIndex.set(i)"
										>
											<img
												[src]="getProductImageUrl(img.path)"
												[alt]="store.product()?.name"
												class="w-full h-full object-cover"
											/>
										</button>
									}
									@if (store.images().length > 4) {
										<button
											type="button"
											class="shrink-0 w-11 h-11 rounded-lg border border-gray-200 bg-gray-100 text-gray-600 text-xs font-medium flex items-center justify-center hover:bg-gray-200 focus:outline-none focus:ring-1 focus:ring-[#e30613] transition-colors cursor-pointer"
											(click)="openProductGallery(4)"
											title="Ещё {{ store.images().length - 4 }} фото"
										>
											+{{ store.images().length - 4 }}
										</button>
									}
								</div>
							</div>
						}
						@if (store.inCatalogs()) {
							<button
								pButton
								type="button"
								label="Каталоги"
								icon="pi pi-book"
								class="p-button-outlined p-button-sm border-[#e30613]! text-[#e30613]! hover:bg-[#e30613]/10! w-full"
								(click)="openCatalogModal()"
							></button>
						}

						@if (store.kits().length > 0) {
							<app-offer-kits-panel
								[kits]="store.kits()"
								[mainProduct]="{
									brand: store.product()?.brand ?? null,
									oem: store.product()?.oem ?? null,
								}"
								[selectedKit]="store.selectedKit()"
								[selectedKitItem]="store.selectedKitItem()"
								[isMainProduct]="store.isMainProduct()"
								(selectKit)="onSelectKit($event)"
								(selectKitItem)="onSelectKitItem($event)"
								(resetToMainProduct)="store.resetToMainProduct()"
							/>
						}

						@if (store.associated().length > 0) {
							<app-offer-associated-panel
								[items]="store.associated()"
								(productClick)="onProductClick($event)"
							/>
						}

						@if (store.complexReplaces().length > 0) {
							<app-offer-complex-replaces-panel
								[items]="store.complexReplaces()"
								(productClick)="onProductClick($event)"
							/>
						}

						@if (store.alternatives().length > 0) {
							<app-offer-alternatives-panel
								[items]="store.alternatives()"
								(productClick)="onProductClick($event)"
							/>
						}

						<!-- Программы сувениров WIRKSAM — тёмный блок как на главной -->
						<section
							class="relative flex min-w-0 flex-col overflow-hidden rounded-2xl bg-[#22262d] shadow-xl"
						>
							<div class="relative h-40 w-full shrink-0">
								<img
									src="assets/images/main/5.png"
									alt="Программы сувениров WIRKSAM"
									class="h-full w-full object-cover object-center"
								/>
								<div
									class="pointer-events-none absolute inset-0"
									style="background: linear-gradient(to bottom, transparent 76%, #22262d 100%);"
								></div>
							</div>
							<div class="flex flex-1 flex-col p-4">
								<h2 class="text-base font-black text-white md:text-lg">
									Программы сувениров WIRKSAM
								</h2>
								<div class="mt-1.5 h-1 w-8 rounded-full bg-[#e30613]"></div>
								<p class="mt-4 max-w-xl text-sm leading-relaxed text-gray-300">
									Брендированная одежда и аксессуары для корпоративных программ.
									Куртки, поло, рюкзаки и мерч с логотипами Wirksam и ETS group.
								</p>
								<a
									href="https://etsgroup.ru/articles/wirksam"
									target="_blank"
									rel="noopener"
									class="group mt-4 inline-flex w-fit items-center gap-1 rounded-xl bg-[#e30613] px-3 py-2 text-sm font-semibold text-white transition hover:bg-[#c80511]"
								>
									Подробнее
									<span class="transition group-hover:translate-x-0.5">→</span>
								</a>
							</div>
						</section>
					</div>

					<!-- Правая панель: offers — тянется по высоте до левой колонки -->
					<div class="flex min-h-0 min-w-0 flex-1 flex-col">
						<ets-offer-offers-panel
							[offers]="store.offers()"
							[offersLoading]="store.offersLoading()"
							[headerTitle]="offersPanelTitle()"
							[showBackButton]="!store.isMainProduct()"
							[loyaltyEnabled]="accountStore.accountDetail()?.loyaltyEnabled === true"
							[filterOnlyInStock]="onlyInStock()"
							[filterSelectedBrands]="selectedBrands()"
							[productImages]="store.offersPanelImages()"
							[kitBadgeByProductId]="kitBadgeByProductId()"
							(back)="store.resetToMainProduct()"
							(onlyInStockChange)="onOnlyInStockChange($event)"
							(selectedBrandsChange)="onSelectedBrandsChange($event)"
							(badgeClick)="openKitBadgeModal($event)"
							(openCatalog)="openCatalogModalForProduct($event)"
							(addToBasket)="onAddToBasket($event)"
							(removeFromBasket)="onRemoveFromBasket($event)"
						/>
					</div>
				</div>

				<!-- Drawer: тот же компонент комплектов, что и в левой панели; по клику — запрос и обновление офферов -->
				<p-drawer
					[header]="kitBadgeModalTitle()"
					[visible]="kitBadgeModalPayload() !== null"
					position="left"
					styleClass="!w-full md:!w-[42rem]"
					(visibleChange)="onKitBadgeModalVisibleChange($event)"
				>
					<app-offer-kits-panel
						[kits]="filteredKitsForModal()"
						[mainProduct]="{
							brand: store.product()?.brand ?? null,
							oem: store.product()?.oem ?? null,
						}"
						[selectedKit]="store.selectedKit()"
						[selectedKitItem]="store.selectedKitItem()"
						[isMainProduct]="store.isMainProduct()"
						[highlightProductId]="kitBadgeModalPayload()"
						[showTitle]="false"
						[fullWidth]="true"
						(selectKit)="onSelectKitFromDrawer($event)"
						(selectKitItem)="onSelectKitItemFromDrawer($event)"
						(resetToMainProduct)="onResetToMainProductFromDrawer()"
					/>
				</p-drawer>

				<!-- Модальное окно: каталоги товара -->
				<p-dialog
					header="Каталоги"
					[visible]="catalogModalVisible()"
					[modal]="true"
					[style]="{ width: '90vw', maxWidth: '1200px' }"
					[contentStyle]="{ overflow: 'auto', maxHeight: '85vh' }"
					[draggable]="false"
					[resizable]="true"
					(visibleChange)="onCatalogModalVisibleChange($event)"
				>
					<div class="catalog-modal-content min-h-[500px]">
						@if (catalogLoading()) {
							<p class="text-gray-500 py-4">Загрузка дерева каталога...</p>
						} @else if (catalogError()) {
							<p class="text-red-600 py-4">{{ catalogError() }}</p>
						} @else {
							<ets-catalog-tree
								styleClass=""
								treeStyleClass=""
								catalogProductsStyleClass=""
								panZoomStyleClass=""
								[panelSizes]="[20, 25, 55]"
								[catalogLevels]="catalogLevels()"
								[products]="catalogProductsList()"
								[activeId]="catalogActiveCardId()"
								[menuOpenId]="catalogMenuOpenId()"
								[analogueVisible]="false"
								(nodeClick)="onCatalogNodeClick($event)"
								(activeToggle)="catalogActiveCardId.set($event)"
								(menuToggle)="onCatalogMenuToggle($event)"
								(menuClose)="catalogMenuOpenId.set(null)"
							></ets-catalog-tree>
						}
					</div>
				</p-dialog>
			} @else {
				<p class="text-gray-400 py-8">Ожидание загрузки данных...</p>
			}
		</div>
	`,
})
export class OfferPageComponent implements OnInit {
	readonly store = inject(ProductOfferStore);
	private readonly route = inject(ActivatedRoute);
	readonly accountStore = inject(AccountStore);
	private readonly basketStore = inject(BasketStore);
	private readonly destroyRef = inject(DestroyRef);
	private readonly catalogFacade = inject(CatalogFacade);
	private readonly catalogProductsStore = inject(CatalogProductsStore);
	private readonly offerPageFilterStorage = inject(OfferPageFilterStorageService);

	readonly accountName = this.accountStore.clientName;
	readonly basketTitle = this.basketStore.activeBasketTitle;

	/** Модальное окно каталогов */
	readonly catalogModalVisible = signal(false);
	readonly catalogLevels = this.catalogFacade.levels;
	readonly catalogLoading = this.catalogFacade.loading;
	readonly catalogError = this.catalogFacade.error;
	readonly catalogProductsList = this.catalogProductsStore.products;
	readonly catalogActiveCardId = signal<number | null>(null);
	readonly catalogMenuOpenId = signal<number | null>(null);

	/** Индекс выбранного фото для главного отображения. */
	readonly selectedImageIndex = signal(0);

	/** Первые 4 картинки для миниатюр; остальные — через Fancybox. */
	readonly visibleThumbnails = computed(() => this.store.images().slice(0, 4));

	/** Подпись для текущего выбранного фото: brand и oem приходят с бэка в каждом image. */
	readonly selectedImageBrandOem = computed(() => {
		const images = this.store.images();
		const img = images[this.selectedImageIndex()];
		return img ? `${img.brand ?? ''} ${img.oem ?? ''}`.trim() : '';
	});

	private readonly productImagesBase = 'https://api.etsgroup.ru/productImages';

	getProductImageUrl(path: string): string {
		return path ? this.productImagesBase + path : '';
	}

	/** Открыть галерею фото товара в Fancybox с указанного индекса. Подпись в Fancybox: «Фото {brand} {oem}». */
	openProductGallery(startIndex: number): void {
		const images = this.store.images();
		if (images.length === 0) return;
		const slides = images.map(img => ({
			src: this.getProductImageUrl(img.path),
			caption: `Фото ${(img.brand ?? '').trim()} ${(img.oem ?? '').trim()}`.trim() || undefined,
		}));
		Fancybox.show(slides, { startIndex: Math.min(startIndex, images.length - 1) });
	}

	/** Фильтр «только в наличии» — состояние страницы. Читается из localStorage только в ngOnInit. */
	readonly onlyInStock = signal(false);
	/** Выбранные бренды для фильтра офферов. Синхронизируется с localStorage (как onlyInStock). */
	readonly selectedBrands = signal<string[]>([]);

	constructor() {
		effect(() => {
			const images = this.store.images();
			const idx = this.selectedImageIndex();
			if (images.length > 0 && idx >= images.length) {
				this.selectedImageIndex.set(0);
			}
		});
	}

	onOnlyInStockChange(value: boolean): void {
		this.onlyInStock.set(value);
		this.offerPageFilterStorage.setOnlyInStock(value);
	}

	onSelectedBrandsChange(brands: string[]): void {
		this.selectedBrands.set(brands);
		this.offerPageFilterStorage.setSelectedBrands(brands);
	}

	/** По productId — флаги «Комплект» и «В комплекте». Товар может быть и тем и другим одновременно. Для правой панели — из offersPanelKits. */
	readonly kitBadgeByProductId = computed((): Record<number, KitBadgeFlags> => {
		const map: Record<number, KitBadgeFlags> = {};
		const kits = this.store.offersPanelKits();
		for (const kit of kits) {
			if (!map[kit.id]) map[kit.id] = { isKit: false, isInKit: false };
			map[kit.id].isKit = true;
			for (const item of kit.items ?? []) {
				if (!map[item.id]) map[item.id] = { isKit: false, isInKit: false };
				map[item.id].isInKit = true;
			}
		}
		return map;
	});

	/** productId, для которого открыта модалка комплектов (null — модалка закрыта). */
	readonly kitBadgeModalPayload = signal<number | null>(null);

	/** Заголовок модалки: «Комплект», «Входит в комплект» или «Комплект и входит в комплект». */
	readonly kitBadgeModalTitle = computed(() => {
		const productId = this.kitBadgeModalPayload();
		const flags = productId != null ? this.kitBadgeByProductId()[productId] : null;
		if (!flags) return '';
		if (flags.isKit && flags.isInKit) return 'Комплект и входит в комплект';
		if (flags.isKit) return 'Комплект';
		return 'Входит в комплект';
	});

	/** Комплекты для модалки: где этот товар является комплектом ИЛИ входит в состав (объединение). Из offersPanelKits. */
	readonly filteredKitsForModal = computed((): Kit[] => {
		const productId = this.kitBadgeModalPayload();
		const kits = this.store.offersPanelKits();
		if (productId == null) return [];
		const asKit = kits.filter(k => k.id === productId);
		const asItem = kits.filter(k => k.items?.some(it => it.id === productId) ?? false);
		const seen = new Set<number>();
		const result: Kit[] = [];
		for (const k of [...asKit, ...asItem]) {
			if (!seen.has(k.id)) {
				seen.add(k.id);
				result.push(k);
			}
		}
		return result;
	});

	/** Заголовок панели офферов: «Предложения» или «Предложения из комплекта / альтернативы …». */
	readonly offersPanelTitle = computed(() => {
		const related = this.store.selectedRelatedProduct();
		if (related) return related.label;
		const item = this.store.selectedKitItem();
		if (item) {
			return `Предложения из комплекта ${item.brand ?? ''} ${item.oem ?? ''}`.trim();
		}
		const kit = this.store.selectedKit();
		if (kit) {
			return `Предложения из комплекта ${kit.brand ?? ''} ${kit.oem ?? ''}`.trim();
		}
		return 'Предложения';
	});

	ngOnInit(): void {
		this.onlyInStock.set(this.offerPageFilterStorage.getOnlyInStock());
		this.selectedBrands.set(this.offerPageFilterStorage.getSelectedBrands());

		this.route.params.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
			const brand = params['brand'];
			const article = params['article'];

			if (brand && article) {
				const state =
					typeof history !== 'undefined'
						? (history.state as { hitId?: number; productId?: number } | undefined)
						: undefined;

				this.store.load({
					brand,
					article,
					hitId: state?.hitId,
					productId: state?.productId,
				});
			}
		});
	}

	onSelectKit(kit: Kit): void {
		this.store.selectKit(kit);
	}

	onSelectKitItem(item: KitWithQnt): void {
		this.store.selectKitItem(item);
	}

	/** Выбор комплекта из drawer — тот же запрос, затем закрытие drawer. */
	onSelectKitFromDrawer(kit: Kit): void {
		this.store.selectKit(kit);
		this.kitBadgeModalPayload.set(null);
	}

	/** Выбор элемента комплекта из drawer — тот же запрос, затем закрытие drawer. */
	onSelectKitItemFromDrawer(item: KitWithQnt): void {
		this.store.selectKitItem(item);
		this.kitBadgeModalPayload.set(null);
	}

	/** Сброс на основной товар из drawer — закрытие drawer. */
	onResetToMainProductFromDrawer(): void {
		this.store.resetToMainProduct();
		this.kitBadgeModalPayload.set(null);
	}

	/** Признак «в наличии» по stockType (как в панели комплектов). */
	isKitInStock(stockType: StockType | null | undefined): boolean {
		return stockType === StockType.ProductInStock || stockType === StockType.CrossInStock;
	}

	/** true, если productId входит в состав комплекта (и не является самим комплектом). */
	isProductIdInKitItems(productId: number | null, kit: Kit): boolean {
		if (productId == null || productId === kit.id) return false;
		return kit.items?.some(it => it.id === productId) ?? false;
	}

	openKitBadgeModal(payload: { productId: number }): void {
		this.kitBadgeModalPayload.set(payload.productId);
	}

	onKitBadgeModalVisibleChange(visible: boolean): void {
		if (!visible) this.kitBadgeModalPayload.set(null);
	}

	onProductClick(payload: ProductClickPayload): void {
		if (payload.productId != null) {
			const suffix = [payload.brand, payload.oem].filter(Boolean).join(' ').trim() || 'Товар';
			const title = payload.offersPanelTitlePrefix
				? `${payload.offersPanelTitlePrefix} ${suffix}`.trim()
				: suffix;
			this.store.selectRelatedProduct(payload.productId, title);
		}
	}

	onAddToBasket(event: { offer: OfferCalculated; quantity: number; avia: boolean }): void {
		const { offer, quantity, avia } = event;
		// Базовая цена без авиа; авиа учитывается на уровне корзины по направлениям.
		const price = offer.prices.price;
		void this.basketStore.addItemToBasket({
			offerId: offer.id,
			hitId: offer.hitId ?? 0,
			qty: quantity,
			price,
			avia: avia ?? false,
			offer,
		});
	}

	onRemoveFromBasket(offer: OfferCalculated): void {
		void this.basketStore.removeItemFromBasket(offer.id);
	}

	openCatalogModal(): void {
		const productId = this.store.product()?.id;
		if (productId == null) return;
		this.openCatalogModalForProduct(productId);
	}

	/** Открыть модалку каталогов для указанного productId (из заголовка страницы или из группы в панели офферов). */
	openCatalogModalForProduct(productId: number): void {
		this.catalogFacade.setTreeParams({ productId: String(productId) });
		this.catalogFacade.loadTree({ productId: String(productId), limit: 1000 });
		this.catalogModalVisible.set(true);
	}

	onCatalogModalVisibleChange(visible: boolean): void {
		this.catalogModalVisible.set(visible);
		if (!visible) {
			this.catalogActiveCardId.set(null);
			this.catalogMenuOpenId.set(null);
		}
	}

	onCatalogNodeClick(id: string | number | null): void {
		if (id === null || id === undefined) return;
		const numericId = typeof id === 'string' ? Number(id) : (id as number);
		if (!Number.isFinite(numericId)) return;
		// Передаём hitId из текущего оффера, чтобы точки каталога подсвечивались (пробит/куплен)
		const hitId =
			this.store.offers()[0]?.hitId != null ? Number(this.store.offers()[0].hitId) : null;
		this.catalogProductsStore.loadFor(numericId, { hitId, networkOnly: false });
	}

	onCatalogMenuToggle(id: number | string): void {
		const num = typeof id === 'string' ? Number(id) : id;
		this.catalogMenuOpenId.set(this.catalogMenuOpenId() === num ? null : num);
	}
}

