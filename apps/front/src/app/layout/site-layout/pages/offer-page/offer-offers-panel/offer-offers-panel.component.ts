import {
	Component,
	computed,
	ElementRef,
	effect,
	input,
	output,
	signal,
	ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { OfferCalculated } from '../../../../../../../../common/back-gql/graphql';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { SelectButtonModule } from 'primeng/selectbutton';
import { Popover } from 'primeng/popover';
import { CheckboxModule } from 'primeng/checkbox';
import { PrimeTemplate } from 'primeng/api';
import { SkeletonModule } from 'primeng/skeleton';
import { AddToBasketButtonComponent } from '../../../components/add-to-basket-button/add-to-basket-button.component';
import { Fancybox } from '@fancyapps/ui';

/** Группа офферов по productId (один товар = бренд + артикул). */
export interface BrandGroup {
	productId: number;
	brand: string;
	oem: string;
	offers: OfferCalculated[];
}

/** Признаки комплекта для товара: может быть и комплектом, и входить в комплект одновременно. */
export interface KitBadgeFlags {
	isKit: boolean;
	isInKit: boolean;
}

/** Бренды, доступные в фильтре по бренду (попап с чекбоксами). */
export const BRAND_FILTER_OPTIONS = ['WIRKSAM', 'ER', 'ZF', 'KACMAZLAR'] as const;

/** Миниатюра фото товара для отображения в заголовке группы (productId — для фильтра по группе). */
export interface ProductImageThumb {
	id: number;
	path: string;
	/** Совпадает с productId группы; может быть null из GraphQL (Maybe). */
	productId?: number | null;
}

/**
 * Панель предложений (offers). Не знает о комплектах и контексте — только отображает
 * переданные offers, заголовок и опциональную кнопку «Назад».
 * Родитель прокидывает headerTitle и showBackButton; при клике «Назад» эмитится back.
 * Фильтр «только в наличии» оставляет офферы с delivery.srok === 0.
 * Офферы отображаются сгруппированными по бренду (логика группировки как в offers-list).
 */
@Component({
	selector: 'ets-offer-offers-panel',
	standalone: true,
	imports: [
		CommonModule,
		FormsModule,
		ButtonModule,
		TooltipModule,
		ToggleSwitchModule,
		SelectButtonModule,
		Popover,
		CheckboxModule,
		PrimeTemplate,
		SkeletonModule,
		AddToBasketButtonComponent,
	],
	styles: [
		`
			:host {
				display: flex;
				min-width: 0;
				min-height: 0;
				flex: 1 1 0%;
				flex-direction: column;
			}
		`,
	], 
	template: `
		<div
			class="flex min-h-0 min-w-0 flex-1 flex-col bg-white rounded-2xl px-0 py-4 md:p-4 shadow-xl pb-15"
		>
			<!-- Заголовок: на мобилке 2 строки — заголовок, затем фильтры -->
			<div class="flex flex-col md:flex-row md:items-center gap-3 mb-3">
				<div class="flex items-center gap-3 min-w-0">
					@if (showBackButton()) {
						<button
							pButton
							type="button"
							icon="pi pi-arrow-left"
							label="Назад"
							class="p-button-secondary p-button-sm"
							(click)="back.emit()"
						>
							
						</button>
					}
					<div class="flex flex-col min-w-0">
						<span class="text-lg font-semibold">{{ headerTitle() }}</span>
						<span class="text-sm text-gray-400 flex flex-wrap items-center gap-x-1 gap-y-1">
							<span>Найдено {{ offers().length }} предложений</span>
							@if ((filterOnlyInStock() || hasActiveBrandFilter()) && offers().length > filteredOffers().length) {
								<span
									class="inline-flex items-center gap-2 rounded-lg bg-[#22262d] px-2.5 py-1 text-white"
								>
									<span class="font-semibold whitespace-nowrap">
										{{ offers().length - filteredOffers().length }} скрыто фильтрами
									</span>
									<a
										href="javascript:void(0)"
										class="text-sm text-white/90 underline hover:text-white shrink-0"
										(click)="clearOnlyInStockFilter($event)"
									>
										Снять фильтр
									</a>
								</span>
							}
						</span>
					</div>
				</div>
				<div class="flex flex-wrap items-center gap-3 w-full md:w-auto md:ml-auto">
					<div #brandFilterTrigger class="inline-flex" (click)="openBrandFilterPopover($event)">
						<button
							pButton
							type="button"
							icon="pi pi-filter"
							[label]="brandFilterButtonLabel()"
							severity="secondary"
							rounded
							size="small"
							
						></button>
					</div>
					<p-popover #brandFilterPopover [dismissable]="true">
						<div class="p-3 flex flex-col gap-2 min-w-[10rem]">
							<span class="text-sm font-semibold text-gray-700">Бренды</span>
							@for (brand of brandFilterOptions; track brand) {
								<div class="flex items-center gap-2">
									<p-checkbox
										[ngModel]="selectedBrandsSet().has(brand)"
										(ngModelChange)="toggleBrandFilter(brand, $event)"
										[inputId]="'brand-filter-' + brand"
										[binary]="true"
									></p-checkbox>
									<label [for]="'brand-filter-' + brand" class="text-sm cursor-pointer">{{ brand }}</label>
								</div>
							}
						</div>
					</p-popover>

					<label for="toggleOnlyInStock" class="flex items-center gap-2 cursor-pointer">
						<p-toggleSwitch
							inputId="toggleOnlyInStock"
							[(ngModel)]="onlyInStockValue"
							(ngModelChange)="onOnlyInStockChange($event)"
						></p-toggleSwitch>
						<span class="text-sm whitespace-nowrap">Только в наличии</span>
					</label>
				</div>
			</div>

			<!-- Таблица offers по группам брендов -->
			@if (offersLoading()) {
				<div class="flex flex-col gap-0">
					@for (g of [1, 2, 3]; track g) {
						<div class="relative border-b border-gray-200 bg-white overflow-visible px-2 md:px-0 pb-4">
							<!-- Заголовок группы скелетон -->
							<div
								class="flex items-center gap-2 md:gap-4 px-0 py-4 md:px-4 text-sm rounded-t-lg"
								style="background: linear-gradient(180deg, #f8fafdd1, transparent);"
							>
								<div class="shrink-0 flex items-center justify-center md:w-10">
									<p-skeleton shape="circle" size="1.75rem" />
								</div>
								<div class="min-w-0 shrink flex-1 flex flex-col gap-1">
									<p-skeleton width="100%" height="0.875rem" />
									<p-skeleton width="100%" height="0.75rem" />
								</div>
								<div class="flex items-center gap-1.5 shrink-0 flex-wrap max-md:ml-auto">
									<p-skeleton shape="circle" size="1.75rem" />
									<p-skeleton shape="circle" size="1.75rem" />
								</div>
							</div>
							<!-- Строки предложений скелетон -->
							@for (r of [1, 2]; track r) {
								<div class="flex items-center w-full gap-2 px-0 py-1 md:gap-4 md:px-4">
									<div class="hidden md:block w-10 shrink-0"></div>
									<div class="flex flex-col gap-0.5 flex-1 min-w-0 md:contents md:flex-initial">
										<p-skeleton width="100%" height="0.875rem" class="md:flex-[0_0_14%]" />
										<p-skeleton width="100%" height="0.75rem" class="max-md:hidden" />
										<div class="flex items-center justify-start md:justify-end shrink-0 w-full md:w-[6rem]">
											<p-skeleton width="100%" height="1.5rem" borderRadius="0.5rem" />
										</div>
									</div>
									<div class="flex flex-1 min-w-0 items-center justify-end shrink-0 md:flex-none md:w-[5.5rem]">
										<p-skeleton width="100%" height="0.875rem" />
									</div>
									<div class="flex flex-1 min-w-0 items-center justify-end shrink-0 md:flex-none md:w-[8rem]">
										<p-skeleton width="100%" height="2rem" borderRadius="0.375rem" />
									</div>
								</div>
							}
						</div>
					}
				</div>
			} @else if (filteredOffers().length === 0) {
				@if (offers().length > 0 && (filterOnlyInStock() || hasActiveBrandFilter())) {
					<!-- Все скрыты фильтрами — счётчик и ссылка в заголовке -->
				} @else {
					<p class="text-gray-400 text-sm">Нет предложений</p>
				}
			} @else {
				<div class="flex flex-col gap-0">
					@for (item of groupsWithVisible(); track item.index) {
						<div
							class="relative border-b border-gray-200  bg-white overflow-visible px-2 md:px-0 pb-4"
						>
							<!-- Заголовок группы: две колонки (изображение | бренд+артикул), затем кнопки — сетка как в строках предложений -->
							<div
								class="flex items-center gap-2 md:gap-4 px-0 py-4 md:px-4 text-sm rounded-t-lg"
								style="background: linear-gradient(180deg, #f8fafdd1, transparent);"
							>
								<div class="shrink-0 flex items-center justify-center md:w-10">
									<img
										[src]="
											'https://old.etsgroup.ru/img_serv/brands/' +
											item.group.brand +
											'.png'
										"
										[alt]="item.group.brand"
										class="w-7 h-7 shrink-0 grayscale-60 opacity-80"
									/>
								</div>
								<div
									class="min-w-0 shrink truncate md:flex-[0_0_14%] md:shrink-0"
									style="line-height:16px;"
								>
									<span class="block font-semibold truncate">
										{{ item.group.brand }}
									</span>
									<span class="block truncate">{{ item.group.oem }}</span>
								</div>
								<div
									class="flex items-center gap-1.5 shrink-0 flex-wrap max-md:ml-auto"
								>
									@if (item.group.brand === 'WIRKSAM') {
										<button
											pButton
											type="button"
											icon="pi pi-gift"
											pTooltip="Акция WIRKSAM. При единовременном заказе продукции бренда WIRKSAM можно получить подарок."
											class="p-button-rounded p-button-danger p-button-outlined p-button-sm shrink-0"
										>
										</button>
									}
									@if (getImagesForGroup(item.group.productId).length > 0) {
										<button
											pButton
											type="button"
											icon="pi pi-image"
											pTooltip="Фото товара"
											(click)="openProductGallery(getImagesForGroup(item.group.productId), item.group)"
											class="p-button-rounded p-button-secondary p-button-outlined p-button-sm shrink-0"
										>
										</button>
									}
									@if (isGroupInCatalogs(item.group)) {
										<button
											pButton
											type="button"
											icon="pi pi-book"
											pTooltip="Каталоги"
											class="p-button-rounded p-button-secondary p-button-outlined p-button-sm shrink-0"
											(click)="
												openCatalog.emit(item.group.productId);
												$event.stopPropagation()
											"
										>
											
										</button>
									}
									@if (getKitBadge(item.group.productId); as flags) {
										@if (flags.isKit) {
											<button
												pButton
												type="button"
												icon="pi pi-box"
												pTooltip="Является комплектом"
												class="p-button-rounded p-button-secondary p-button-outlined p-button-sm shrink-0"
												(click)="
													$event.stopPropagation();
													badgeClick.emit({
														productId: item.group.productId,
													})
												"
											>
												
											</button>
										}
										@if (flags.isInKit) {
											<button
												pButton
												type="button"
												
												icon="pi pi-link"
												pTooltip="Входит в комплект"
												class="p-button-rounded p-button-secondary p-button-outlined p-button-sm shrink-0"
												(click)="
													$event.stopPropagation();
													badgeClick.emit({
														productId: item.group.productId,
													})
												"
											>
												
											</button>
										}
									}
									@let headOffer = item.group.offers[0];
									@if (hasWeightBadge(headOffer?.weight) || hasDimensions(headOffer?.dimensions)) {
										<button
											pButton
											type="button"
											[pTooltip]="formatWeightDimensionsTooltip(headOffer?.weight, headOffer?.dimensions)"
											[escape]="false"
											class="p-button-text p-button-secondary p-button-sm shrink-0 font-normal! text-sm"
										>
											{{ formatWeightDimensionsLabel(headOffer?.weight, headOffer?.dimensions) }}
										</button>
									}
								</div>
							</div>
							@for (offer of item.visibleOffers; track offer.id) {
								<div
									class="flex items-center w-full gap-2 px-0 py-1 md:gap-4 md:px-4"
								>
									<!-- Пустой блок той же ширины, что и блок с изображением в заголовке — выравнивание и отступ (скрыт на мобилке) -->
									<div class="hidden md:block w-10 shrink-0"></div>
									<!-- На мобильном: три равных блока (flex-1); на десктопе — пять колонок через md:contents -->
									<div
										class="flex flex-col gap-0.5 flex-1 min-w-0 md:contents md:flex-initial"
									>
										<span
											class=" truncate text-sm md:flex-[0_0_14%]"
											[class.text-green-800]="offer.pricelist.isEts"
											[class.text-gray-400]="!offer.pricelist.isEts"
										>
											{{ offer.pricelist.shortName }}
										</span>
										<span class="text-sm text-gray-700 truncate max-md:hidden">
											{{ offer.name }}
										</span>
										<div
											class="flex flex-col min-w-0 flex-[1_1_0] shrink-0 max-md:hidden"
										>
											<!-- @if (offer.weight) {
                        <span class="text-xs text-gray-400">Вес: {{ offer.weight }}</span>
                      } -->
										</div>
										<div
											class="flex items-center justify-start md:justify-end shrink-0 w-full md:w-[6rem]"
										>
											<ng-container
												[ngTemplateOutlet]="deliveryToggle"
												[ngTemplateOutletContext]="{
													$implicit: offer,
													grouped: true,
												}"
											></ng-container>
										</div>
									</div>
									<div
										class="flex flex-1 min-w-0 items-center justify-end shrink-0 text-right md:flex-none md:w-[5.5rem]"
									>
										<div class="flex flex-col items-end">
											@if (offer.prices.specialPrice) {
												<span
													class="text-orange-600 font-medium whitespace-nowrap font-onest"
												>
													{{
														offer.prices.specialPrice
															| number: '1.0-0' : 'ru-RU'
													}}
													₽
												</span>
											} @else {
												<span class="whitespace-nowrap font-onest">
													{{ offer.prices.price | number: '1.0-0' : 'ru-RU' }}
													₽
												</span>
											}
											@if (loyaltyEnabled() && (offer.loyaltyScope ?? 0) > 0) {
												<span
													class="text-xs text-amber-700 whitespace-nowrap cursor-help"
													pTooltip="Баллов получите, если купите этот товар"
													tooltipPosition="top"
												>
													+{{ offer.loyaltyScope | number: '1.0-0' : 'ru-RU' }} баллов
												</span>
											}
										</div>
									</div>
									<div
										class="flex flex-1 min-w-0 items-center justify-end shrink-0 md:flex-none md:w-[8rem]"
									>
										<app-add-to-basket-button
											[isInCart]="!!offer.basketItem"
											[quantityInCart]="offer.basketItem?.quantity ?? 0"
											[multiplicity]="offer.multyQty ?? 1"
											[rest]="offer.rest"
											(addToBasket)="handleAddToBasket(offer, $event)"
											(removeFromBasket)="handleRemoveFromBasket(offer)"
										/>
									</div>
								</div>
							}
							@if (item.hiddenCount > 0) {
								<div
									class="absolute left-auto bottom-[-10px] right-2.5 z-10 pointer-events-auto -mb-px"
								>
									<button
										type="button"
										class="bg-white text-sm px-1 rounded text-[#e30613] hover:underline cursor-pointer"
										(click)="toggleGroupExpanded(item.index)"
									>
										{{
											item.isExpanded
												? 'Скрыть'
												: 'Показать ещё ' + item.hiddenCount
										}}
									</button>
								</div>
							}
						</div>
					}
				</div>
			}
			@if (
				!offersLoading() &&
				offers().length > 0 &&
				(filterOnlyInStock() || hasActiveBrandFilter()) &&
				offers().length > filteredOffers().length
			) {
				<div
					class="mt-6 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 rounded-2xl bg-[#22262d] px-4 py-4 text-center text-sm text-white"
				>
					<i class="pi pi-filter text-white/90"></i>
					<span class="font-semibold">
						{{ offers().length - filteredOffers().length }} скрыто фильтрами
					</span>
					<a
						href="javascript:void(0)"
						class="text-white/90 underline hover:text-white"
						(click)="clearOnlyInStockFilter($event)"
					>
						Снять фильтр
					</a>
				</div>
			}
			<ng-template #deliveryToggle let-offer="$implicit" let-grouped="grouped">
				@if (isInStock(offer)) {
					<span
						class="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-sm font-medium text-green-800"
					>
						В наличии
					</span>
				} @else {
					<p-selectButton
						[options]="getDeliverySwitcherOptions(offer)"
						[ngModel]="getDeliveryAvia(offer)"
						(ngModelChange)="setDeliveryAvia(offer.id, $event)"
						optionLabel="term"
						optionValue="value"
						[size]="grouped ? 'small' : undefined"
						[styleClass]="
							grouped
								? 'whitespace-nowrap [&_.p-togglebutton-content]:!px-1 [&_.p-togglebutton-content]:!gap-0.5 [&_.p-button]:!bg-cyan-500 !p-0.5 [&_.p-button]:!py-0.5 [&_.p-button]:!gap-0 [&_.p-button]:!px-0 [&_.p-button]:!text-xs [&_.p-button]:!font-normal  [&_.p-button_.p-button-icon]:!text-[10px]'
								: 'whitespace-nowrap inline-flex flex-nowrap shrink-0 text-xs'
						"
						[allowEmpty]="false"
					>
						<ng-template pTemplate="item" let-option>
							<i [class]="option.icon" class="mr-0 " style="font-size:14px;"></i>
							<span class="font-normal">{{ option.term }}</span>
						</ng-template>
					</p-selectButton>
				}
			</ng-template>
		</div>
	`,
})
export class OfferOffersPanelComponent {
	@ViewChild('brandFilterPopover') brandFilterPopover!: Popover;
	@ViewChild('brandFilterTrigger', { read: ElementRef }) brandFilterTriggerRef!: ElementRef<HTMLElement>;

	readonly offers = input.required<OfferCalculated[]>();
	readonly offersLoading = input<boolean>(false);
	readonly headerTitle = input<string>('Предложения');
	readonly showBackButton = input<boolean>(false);
	readonly loyaltyEnabled = input<boolean>(false);
	/** Фото товара — миниатюры выводятся в заголовке группы (режим «По бренду»). */
	readonly productImages = input<ProductImageThumb[]>([]);
	/** По productId — флаги «Комплект» / «В комплекте» (режим группировки). Товар может быть и тем и другим. */
	readonly kitBadgeByProductId = input<Record<number, KitBadgeFlags>>({});

	readonly back = output<void>();
	/** Клик по бейджу «Комплект» / «В комплекте» — открыть модалку с отфильтрованными комплектами. */
	readonly badgeClick = output<{ productId: number }>();
	/** Открыть модалку каталогов для товара (productId). Только в режиме группировки при inCatalogs. */
	readonly openCatalog = output<number>();
	/** quantity — выбранное пользователем количество при добавлении; avia — тип доставки (true = авиа). */
	readonly addToBasket = output<{ offer: OfferCalculated; quantity: number; avia: boolean }>();
	readonly removeFromBasket = output<OfferCalculated>();
	/** Эмит при изменении фильтра «только в наличии». Родитель владеет состоянием. */
	readonly onlyInStockChange = output<boolean>();
	/** Эмит при изменении набора выбранных брендов (для сохранения в localStorage). */
	readonly selectedBrandsChange = output<string[]>();

	/** Фильтр «только в наличии» — приходит снаружи (input), по умолчанию false. Имя без «on» чтобы не конфликтовать с event binding. */
	readonly filterOnlyInStock = input<boolean>(false);
	/** Выбранные бренды для фильтра — приходят снаружи (из localStorage). */
	readonly filterSelectedBrands = input<string[]>([]);
	/** Текущее значение фильтра для фильтрации и отображения; синхронизируется с input и обновляется сразу при переключении. */
	readonly onlyInStockFilter = signal(false);
	/** Всегда «по бренду»; оставлен для совместимости со скомпилированным шаблоном (переключатель вида убран). */
	readonly viewMode = signal<'groupedByBrand'>('groupedByBrand');
	/** Развёрнутые группы по индексу: expandedByIndex[i] === true — группа i развёрнута. */
	readonly expandedByIndex = signal<boolean[]>([]);
	/** Выбор доставки по offerId: true = авиа, false = авто. По умолчанию авто. */
	readonly deliveryChoiceByOfferId = signal<Map<number, boolean>>(new Map());
	/** Выбранные бренды (локальный сигнал). Синхронизируется с input при изменении извне; при переключении чекбокса обновляется сразу и эмитится родителю. */
	readonly selectedBrands = signal<Set<string>>(new Set());

	/** Список брендов для фильтра (чекбоксы в попапе). */
	readonly brandFilterOptions = BRAND_FILTER_OPTIONS;

	/** Для двустороннего связывания с p-toggleSwitch (нужна мутабельная переменная). */
	onlyInStockValue = false;
	constructor() {
		// Синхронизация с input (родитель прислал значение, в т.ч. восстановленное из localStorage).
		effect(() => {
			this.onlyInStockFilter.set(this.filterOnlyInStock());
		});
		// Синхронизация onlyInStockValue с onlyInStockFilter для p-toggleSwitch (ngModel).
		effect(() => {
			this.onlyInStockValue = this.onlyInStockFilter();
		});
		// Синхронизация выбранных брендов из input (как onlyInStock — родитель загружает из localStorage в ngOnInit и передаёт сюда).
		effect(() => {
			this.selectedBrands.set(new Set(this.filterSelectedBrands()));
		});
	}

	/** Алиас для шаблона (selectedBrandsSet в части мест оставлен для ясности). */
	readonly selectedBrandsSet = this.selectedBrands;

	/** Текст кнопки фильтра по брендам: «Все бренды» или «бренд1, бренд2». */
	readonly brandFilterButtonLabel = computed(() => {
		const brands = this.selectedBrands();
		if (brands.size === 0) return 'Все бренды';
		return [...brands].sort().join(', ');
	});

	/** Отфильтрованные офферы: «только в наличии» + фильтр по брендам (если выбран хотя бы один бренд). */
	readonly filteredOffers = computed(() => {
		let list = this.offers();
		const inStock = this.filterOnlyInStock();
		if (inStock) list = list.filter(o => (o.delivery?.srok ?? -1) === 0);
		const brands = this.selectedBrands();
		if (brands.size > 0) list = list.filter(o => brands.has(o.brand ?? ''));
		return list;
	});

	/** Есть ли активный фильтр по брендам (выбран хотя бы один бренд). */
	readonly hasActiveBrandFilter = computed(() => this.selectedBrands().size > 0);

	/** Группировка по productId (бренд + артикул): группы сортируются по лучшему офферу, внутри группы — по сроку и цене. */
	readonly groupedByBrand = computed((): BrandGroup[] => {
		const list = this.filteredOffers();
		const groups: Record<number, OfferCalculated[]> = {};
		list.forEach(offer => {
			const pid = offer.productId;
			if (!groups[pid]) groups[pid] = [];
			groups[pid].push(offer);
		});

		const sortOffers = (a: OfferCalculated, b: OfferCalculated) => {
			const srokA = a.delivery?.srok ?? Number.MAX_SAFE_INTEGER;
			const srokB = b.delivery?.srok ?? Number.MAX_SAFE_INTEGER;
			if (srokA !== srokB) return srokA - srokB;
			const priceA = a.prices?.price ?? Number.MAX_SAFE_INTEGER;
			const priceB = b.prices?.price ?? Number.MAX_SAFE_INTEGER;
			return priceA - priceB;
		};

		Object.values(groups).forEach(offers => offers.sort(sortOffers));

		const result: BrandGroup[] = Object.entries(groups).map(([productIdStr, offers]) => {
			const productId = Number(productIdStr);
			const first = offers[0];
			return { productId, brand: first?.brand ?? '', oem: first?.oem ?? '', offers };
		});

		result.sort((a, b) => {
			const bestA = a.offers[0];
			const bestB = b.offers[0];
			return sortOffers(bestA, bestB);
		});

		return result;
	});

	/** Группы с видимыми офферами и флагом развёрнутости (ключ по индексу — каждая группа независима). */
	readonly groupsWithVisible = computed(() => {
		const groups = this.groupedByBrand();
		const expandedArr = this.expandedByIndex();
		return groups.map((group, index) => {
			const isExpanded = expandedArr[index] === true;
			const visibleOffers = isExpanded ? group.offers : this.getTopOffers(group);
			const hiddenCount = group.offers.length - this.getTopOffers(group).length;
			return { group, index, visibleOffers, isExpanded, hiddenCount };
		});
	});

	/** В каждой группе: самое быстрое (мин. срок) и самое дешёвое (мин. цена); если один и тот же оффер — один. */
	getTopOffers(group: BrandGroup): OfferCalculated[] {
		const offers = group.offers;
		if (offers.length === 0) return [];
		const fastest = offers.reduce((best, o) =>
			(o.delivery?.srok ?? 999) < (best.delivery?.srok ?? 999) ? o : best,
		);
		const cheapest = offers.reduce((best, o) =>
			(o.prices?.price ?? 999) < (best.prices?.price ?? 999) ? o : best,
		);
		if (fastest.id === cheapest.id) return [fastest];
		return [fastest, cheapest];
	}

	/** Вес для отображения в бейдже: округлённое число, если значение числовое; иначе как есть. */
	roundWeight(weight: string | null | undefined): string {
		if (weight == null || weight === '') return '';
		const n = Number(weight);
		return Number.isFinite(n) ? String(n) : weight;
	}

	hasWeightBadge(weight: string | null | undefined): boolean {
		if (weight == null || weight === '') return false;
		return String(weight).trim() !== '';
	}

	/** Одна строка: вес и Ш×В×Г (через ·), если есть оба. */
	formatWeightDimensionsLabel(
		weight: string | null | undefined,
		dim: OfferCalculated['dimensions'],
	): string {
		const w = this.hasWeightBadge(weight) ? `${this.roundWeight(weight)} кг` : '';
		const d = this.formatDimensionsLabel(dim);
		if (w && d) return `${w} · ${d}`;
		return w || d;
	}

	/** Подсказка: вес и многострочные габариты. */
	formatWeightDimensionsTooltip(
		weight: string | null | undefined,
		dim: OfferCalculated['dimensions'],
	): string {
		const parts: string[] = [];
		if (this.hasWeightBadge(weight)) {
			parts.push(`Вес: ${String(weight)}`);
		}
		const dimHtml = this.formatDimensionsTooltip(dim);
		if (dimHtml) parts.push(dimHtml);
		if (parts.length === 0) return '';
		return parts.join('<br />');
	}

	hasDimensions(dim: OfferCalculated['dimensions']): boolean {
		if (!dim) return false;
		return [dim.width, dim.height, dim.depth].some(
			v => v != null && Number.isFinite(Number(v)),
		);
	}

	/** Округление габарита в см в большую сторону до целого (для отображения). */
	private dimensionCmCeiled(v: number | null | undefined): number | null {
		if (v == null || !Number.isFinite(Number(v))) return null;
		return Math.ceil(Number(v));
	}

	formatDimensionsLabel(dim: OfferCalculated['dimensions']): string {
		if (!dim) return '';
		const parts = [
			this.dimensionCmCeiled(dim.width),
			this.dimensionCmCeiled(dim.height),
			this.dimensionCmCeiled(dim.depth),
		].filter((n): n is number => n != null);
		return parts.length ? `${parts.map(String).join('×')} см` : '';
	}

	/** Значение габарита для подсказки — как пришло с бэка, без округления вверх. */
	private dimensionCmRawLabel(v: number | null | undefined): string | null {
		if (v == null || !Number.isFinite(Number(v))) return null;
		const n = Number(v);
		return n.toLocaleString('ru-RU', {
			useGrouping: false,
			minimumFractionDigits: 0,
			maximumFractionDigits: 20,
		});
	}

	/** HTML для pTooltip при [escape]="false"; только числа и фиксированный текст. */
	formatDimensionsTooltip(dim: OfferCalculated['dimensions']): string {
		if (!dim) return '';
		const lines: string[] = ['Габариты:'];
		const w = this.dimensionCmRawLabel(dim.width);
		const h = this.dimensionCmRawLabel(dim.height);
		const d = this.dimensionCmRawLabel(dim.depth);
		if (w != null) lines.push(`ширина ${w} см`);
		if (h != null) lines.push(`высота ${h} см`);
		if (d != null) lines.push(`глубина ${d} см`);
		if (lines.length <= 1) return '';
		return lines.join('<br />');
	}

	/** Изображения для группы: только с совпадающим productId. */
	getImagesForGroup(productId: number): ProductImageThumb[] {
		return this.productImages().filter(img => img.productId === productId);
	}

	/** Флаги комплекта для productId в режиме группировки (оба могут быть true). */
	getKitBadge(productId: number): KitBadgeFlags | undefined {
		const flags = this.kitBadgeByProductId()[productId];
		if (!flags || (!flags.isKit && !flags.isInKit)) return undefined;
		return flags;
	}

	/** Используется только вне grouped-режима; в grouped-режиме состояние берётся из groupsWithVisible (по индексу). */
	isGroupExpanded(_group: BrandGroup): boolean {
		return false;
	}

	getVisibleOffersForGroup(group: BrandGroup): OfferCalculated[] {
		if (this.isGroupExpanded(group)) return group.offers;
		return this.getTopOffers(group);
	}

	getHiddenCount(group: BrandGroup): number {
		return group.offers.length - this.getTopOffers(group).length;
	}

	toggleGroupExpanded(index: number): void {
		this.expandedByIndex.update(arr => {
			const next = arr.slice();
			while (next.length <= index) next.push(false);
			next[index] = !next[index];
			return next;
		});
	}

	onOnlyInStockChange(value: boolean): void {
		this.onlyInStockFilter.set(value); // сразу, чтобы filteredOffers сработал без ожидания родителя
		this.onlyInStockChange.emit(value);
	}

	/** Снять фильтр «только в наличии» по клику на «Снять фильтр». */
	/** Снять все фильтры: «только в наличии» и фильтр по брендам. */
	clearOnlyInStockFilter(event?: Event): void {
		event?.preventDefault();
		this.onlyInStockFilter.set(false);
		this.onlyInStockChange.emit(false);
		this.selectedBrands.set(new Set());
		this.selectedBrandsChange.emit([]);
	}

	/** Открыть/закрыть попап фильтра по брендам. Popover привязываем к wrapper-div, чтобы не менять классы у кнопки. */
	openBrandFilterPopover(event: Event): void {
		this.brandFilterPopover.toggle(event, this.brandFilterTriggerRef?.nativeElement);
	}

	/** Переключить фильтр по бренду (чекбокс в попапе). */
	toggleBrandFilter(brand: string, checked: boolean): void {
		this.selectedBrands.update(s => {
			const next = new Set(s);
			if (checked) next.add(brand);
			else next.delete(brand);
			return next;
		});
		this.selectedBrandsChange.emit([...this.selectedBrands()]);
	}

	/** Есть ли у группы товар в каталогах (по любому офферу группы). */
	isGroupInCatalogs(group: BrandGroup): boolean {
		return group.offers.some(o => o.inCatalogs === true);
	}

	/** Есть ли у оффера авиа-доставка (aviaSrok=0 считаем «авиа нет»). */
	hasAvia(offer: OfferCalculated): boolean {
		const d = offer.delivery;
		return (
			(d?.aviaSrok != null && (d.aviaSrok as number) > 0) ||
			(d?.aviaPrice != null && (d.aviaPrice as number) > 0)
		);
	}

	/** Текущий выбор доставки: из корзины или из локального выбора (по умолчанию авто). */
	getDeliveryAvia(offer: OfferCalculated): boolean {
		if (offer.basketItem?.avia != null) return !!offer.basketItem.avia;
		return this.deliveryChoiceByOfferId().get(offer.id) ?? false;
	}

	setDeliveryAvia(offerId: number, avia: boolean): void {
		const next = new Map(this.deliveryChoiceByOfferId());
		next.set(offerId, avia);
		this.deliveryChoiceByOfferId.set(next);
	}

	/** Текст срока: при srok === 0 — «в наличии», иначе «X дн.» (с учётом выбора авиа/авто). */
	getDeliveryTerm(offer: OfferCalculated): string {
		const useAvia = this.getDeliveryAvia(offer);
		const d = offer.delivery;
		const srok = useAvia && d?.aviaSrok != null ? (d.aviaSrok as number) : (d?.srok ?? -1);
		return srok === 0 ? 'в наличии' : `${srok} дн.`;
	}

	/** Оффер в наличии (срок авто = 0). */
	isInStock(offer: OfferCalculated): boolean {
		return (offer.delivery?.srok ?? -1) === 0;
	}

	/** Срок для авто (для отображения в switcher). */
	getAutoTerm(offer: OfferCalculated): string {
		const srok = offer.delivery?.srok ?? -1;
		return srok === 0 ? 'в наличии' : `${srok} дн.`;
	}

	/** Срок для авиа (для отображения в switcher). */
	getAviaTerm(offer: OfferCalculated): string {
		const s = offer.delivery?.aviaSrok;
		if (s == null) return '—';
		return s === 0 ? 'в наличии' : `${s} дн.`;
	}

	/** Опции для toggle доставки: один вариант (только авто) или два (авиа первая, затем авто). По умолчанию выбрана машинка (value: false). */
	getDeliverySwitcherOptions(
		offer: OfferCalculated,
	): { value: boolean; icon: string; term: string }[] {
		const auto = { value: false, icon: 'pi pi-truck', term: this.getAutoTerm(offer) };
		if (!this.hasAvia(offer)) return [auto];
		const avia = { value: true, icon: 'pi pi-send', term: this.getAviaTerm(offer) };
		return [avia, auto];
	}

	handleAddToBasket(offer: OfferCalculated, quantity: number): void {
		this.addToBasket.emit({ offer, quantity, avia: this.getDeliveryAvia(offer) });
	}

	handleRemoveFromBasket(offer: OfferCalculated): void {
		this.removeFromBasket.emit(offer);
	}

	private readonly productImagesBase = 'https://api.etsgroup.ru/productImages';

	getProductImageUrl(path: string): string {
		return path ? this.productImagesBase + path : '';
	}

	openProductGallery(
		images: ProductImageThumb[] | string,
		group?: { brand?: string | null; oem?: string | null }
	): void {
		if (!images || (Array.isArray(images) && images.length === 0)) return;
		const brandStr = group ? String(group.brand ?? '').trim() : '';
		const oemStr = group ? String(group.oem ?? '').trim() : '';
		const parts = [brandStr, oemStr].filter(Boolean);
		const captionText = parts.length > 0 ? `Фото ${parts.join(' ')}` : 'Фото';

		if (typeof images === 'string') {
			const src = this.getProductImageUrl(images);
			Fancybox.show([{ src, caption: captionText }], { startIndex: 0 });
			return;
		}

		const slides = images.map(img => ({
			src: this.getProductImageUrl(img.path || (img as unknown as string)),
			caption: captionText,
		}));
		Fancybox.show(slides, { startIndex: 0 });
	}
}
