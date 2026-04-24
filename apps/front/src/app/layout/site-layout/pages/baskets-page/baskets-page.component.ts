import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { SelectButtonModule } from 'primeng/selectbutton';
import { PrimeTemplate } from 'primeng/api';
import { BasketModel, OfferCalculated } from '../../../../../../../common/back-gql/graphql';
import {
	AccountStore,
	BasketStore,
	LoyaltyStore,
	type LoyaltyProductSelection,
} from '../..';
import { LoyaltyProductsBlockComponent, WirksamSouvenirsComponent } from '../../components';

/** Код бренда Wirksam в офферах корзины (для расчёта суммы Wirksam). */
const WIRKSAM_BRAND_CODE = 'wirksam';

/** Парсит строку веса (например "0.5", "0,5", "1.2 кг") в число (кг). Возвращает null, если не удалось. */
function parseWeight(value: string | null | undefined): number | null {
	if (value == null || value === '') return null;
	const s = String(value).trim().replace(',', '.');
	const num = parseFloat(s);
	return Number.isFinite(num) ? num : null;
}

/**
 * Baskets Page — список корзин + содержимое активной корзины.
 * Под списком товаров активной корзины выводится блок сувениров Wirksam (доступность от суммы в корзине).
 */
@Component({
	selector: 'ets-baskets-page',
	standalone: true,
	imports: [
		CommonModule,
		FormsModule,
		ButtonModule,
		SelectButtonModule,
		PrimeTemplate,
		WirksamSouvenirsComponent,
		LoyaltyProductsBlockComponent,
	],
	template: `
		<div class="max-w-7xl mx-auto">
			<div class="mb-4">
				<h1 class="text-2xl font-semibold">Корзины</h1>
				<p class="text-sm text-gray-500 mt-1">
					Аккаунт:
					<strong class="text-gray-800">{{ accountName() }}</strong>
				</p>
			</div>

			@if (loading()) {
				<p class="text-gray-500 py-8">Загрузка корзин...</p>
			} @else if (error()) {
				<p class="text-red-600 py-8">{{ error() }}</p>
			} @else if (baskets().length === 0) {
				<p class="text-gray-500 py-8">Подготавливаем рабочую корзину...</p>
			} @else {
				<!-- Layout: список корзин слева, содержимое справа -->
				<div class="flex gap-6">
					<!-- Левая панель: выбор корзины -->
					<div class="w-64 shrink-0">
						<h3
							class="text-sm font-semibold text-gray-600 uppercase tracking-wide mb-3"
						>
							Корзины
						</h3>
						<div class="flex flex-col gap-1">
							@for (basket of basketsByDate(); track basket.id) {
								<button
									class="w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors cursor-pointer"
									[class.bg-blue-50]="basket.id === activeBasketId()"
									[class.text-blue-700]="basket.id === activeBasketId()"
									[class.font-medium]="basket.id === activeBasketId()"
									[class.hover:bg-gray-50]="basket.id !== activeBasketId()"
									(click)="onMakeActive(basket)"
								>
									<div class="truncate">{{ basket.title ?? 'Без названия' }}</div>
									<div class="text-xs text-gray-500 mt-0.5 font-onest">
										{{ basket.offers.length }} позиций ·
										{{ basket.sum ?? 0 | number: '1.2-2' : 'ru-RU' }} ₽
									</div>
								</button>
							}
						</div>
					</div>

					<!-- Правая панель: содержимое активной корзины -->
					<div class="flex-1 min-w-0 flex flex-col gap-0">
						<div
							class="flex-1 min-w-0 bg-white rounded-2xl p-4 shadow-xl min-h-[400px]"
						>
							@if (activeBasket(); as basket) {
								<div class="flex flex-col mb-3">
									<div class="flex items-start justify-between gap-4 flex-wrap">
										<div class="flex flex-col">
											<span class="text-lg font-semibold">
												{{ basket.title ?? 'Без названия' }}
											</span>
											<span class="text-sm text-gray-400">
												{{ activeOffers().length }}
												{{
													activeOffers().length | i18nPlural: pluralOffers
												}}
												@if (selectedSouvenir()) {
													, 1 сувенир
												}
												@if (selectedLoyaltyProducts().length > 0) {
													, {{ selectedLoyaltyProducts().length }}
													{{
														selectedLoyaltyProducts().length
															| i18nPlural: pluralLoyalty
													}}
												}
											</span>
										</div>
										<div class="flex items-center gap-3 shrink-0">
											@if (basket.dc) {
												<span class="text-sm text-gray-500">
													Создана: {{ basket.dc | date: 'dd.MM.yyyy' }}
												</span>
											}
											<button
												pButton
												type="button"
												icon="pi pi-trash"
												class="p-button-rounded p-button-text p-button-danger p-button-sm"
												title="Удалить корзину"
												(click)="onDeleteBasket()"
											></button>
										</div>
									</div>
								</div>

								@if (
									activeOffers().length === 0 &&
									!selectedSouvenir() &&
									selectedLoyaltyProducts().length === 0
								) {
									<p class="text-gray-500">Корзина пуста.</p>
								} @else {
									<!-- Шапка таблицы -->
									<div
										class="grid grid-cols-[1fr_100px_80px_70px_140px_100px_80px_70px_80px] gap-2 px-4 py-2 bg-gray-100 rounded-t-lg text-xs font-medium text-gray-600 uppercase tracking-wide"
									>
										<span>Товар</span>
										<span>Прайс</span>
										<span class="text-right">Цена</span>
										<span class="text-right">Вес</span>
										<span class="text-right">Кол-во</span>
										<span class="text-right">Сумма</span>
										<span class="text-right">Срок</span>
										<span></span>
									</div>

									<!-- Строки товаров -->
									@for (offer of activeOffers(); track offer.id) {
										<div
											class="grid grid-cols-[1fr_100px_80px_70px_140px_100px_80px_70px_80px] gap-2 px-4 py-3 border-b border-gray-100 text-sm items-center"
										>
											<div class="flex flex-col gap-0.5 min-w-0">
												<span class="font-medium truncate">
													{{ offer.brand }} {{ offer.oem }}
												</span>
												<span class="text-xs text-gray-500 truncate">
													{{ offer.name }}
												</span>
											</div>
											<span class="text-xs text-gray-600 truncate">
												{{ offer.pricelist.shortName }}
											</span>
											<span class="text-right font-medium font-onest">
												{{
													offer.basketItem?.price ?? offer.prices.price
														| number: '1.2-2' : 'ru-RU'
												}}
											</span>
											<span class="text-right text-gray-600">
												{{ offer.weight ?? '—' }}
											</span>
											<span class="flex items-center justify-end gap-0.5">
												<button
													pButton
													type="button"
													icon="pi pi-minus"
													class="p-button-rounded p-button-text p-button-sm"
													[disabled]="
														!offer.basketItem || isMinQuantity(offer)
													"
													title="Уменьшить"
													(click)="onQuantityMinus(offer)"
												></button>
												<input
													type="number"
													class="w-12 h-8 text-center border border-gray-300 rounded text-sm [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
													[value]="offer.basketItem?.quantity ?? 0"
													min="1"
													readonly
												/>
												<button
													pButton
													type="button"
													icon="pi pi-plus"
													class="p-button-rounded p-button-text p-button-sm"
													[disabled]="
														!offer.basketItem || isMaxQuantity(offer)
													"
													title="Увеличить"
													(click)="onQuantityPlus(offer)"
												></button>
											</span>
											<span class="text-right font-medium font-onest">
												@if (offer.basketItem?.sum; as sum) {
													{{ sum | number: '1.2-2' : 'ru-RU' }}
												} @else {
													—
												}
											</span>
											<div
												class="flex items-center justify-end shrink-0 min-w-0"
											>
												@if (showDeliverySwitcher(offer)) {
													<p-selectButton
														[options]="
															getDeliverySwitcherOptions(offer)
														"
														[ngModel]="!!offer.basketItem?.avia"
														(ngModelChange)="
															onAviaChange(offer, $event)
														"
														optionLabel="term"
														optionValue="value"
														class="delivery-switcher"
													>
														<ng-template pTemplate="item" let-option>
															<i
																[class]="option.icon"
																class="mr-1"
															></i>
															<span>{{ option.term }}</span>
														</ng-template>
													</p-selectButton>
												} @else if (isInStockByTerm(offer)) {
													<span
														class="inline-flex items-center rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800"
													>
														В наличии
													</span>
												} @else {
													<span class="text-xs text-gray-500">
														{{ getDeliveryTerm(offer) }}
													</span>
												}
											</div>
											<span class="flex justify-end">
												<button
													pButton
													type="button"
													icon="pi pi-trash"
													class="p-button-rounded p-button-text p-button-danger p-button-sm"
													title="Удалить"
													(click)="removeOffer(offer)"
												></button>
											</span>
										</div>
									}

									<!-- Строка выбранного сувенира (только в сторе) -->
									@if (selectedSouvenir(); as souvenir) {
										<div
											class="grid grid-cols-[1fr_100px_80px_70px_140px_100px_80px_70px_80px] gap-2 px-4 py-3 border-b border-gray-100 text-sm items-center bg-red-50/30"
										>
											<div class="flex items-center gap-2 min-w-0">
												@if (souvenir.imagePath) {
													<img
														[src]="souvenirImageUrl(souvenir.imagePath)"
														[alt]="souvenir.loyaltyProductName"
														class="w-10 h-10 object-contain bg-white rounded border border-gray-200 shrink-0"
													/>
												}
												<div class="flex flex-col gap-0.5 min-w-0">
													<span class="font-medium truncate">
														{{ souvenir.loyaltyProductName
														}}{{
															souvenir.paramValue
																? ' ' + souvenir.paramValue
																: ''
														}}
													</span>
													<span class="text-xs text-red-600">
														Подарок
													</span>
												</div>
											</div>
											<span class="text-xs text-gray-400">—</span>
											<span class="text-right font-medium">0</span>
											<span class="text-right text-gray-600">—</span>
											<span class="text-right">1</span>
											<span class="text-right font-medium">0</span>
											<span class="text-right text-xs text-gray-500">
												{{
													souvenir.srok === 0
														? 'в наличии'
														: souvenir.srok > 0
															? souvenir.srok + ' дн.'
															: '—'
												}}
											</span>
											<span class="flex justify-end">
												<button
													pButton
													type="button"
													icon="pi pi-trash"
													class="p-button-rounded p-button-text p-button-danger p-button-sm"
													title="Удалить"
													(click)="removeSouvenir()"
												></button>
											</span>
										</div>
									}

									<!-- Строки товаров за баллы -->
									@for (lp of selectedLoyaltyProducts(); track lp.paramId) {
										<div
											class="grid grid-cols-[1fr_100px_80px_70px_140px_100px_80px_70px_80px] gap-2 px-4 py-3 border-b border-gray-100 text-sm items-center bg-blue-50/30"
										>
											<div class="flex items-center gap-2 min-w-0">
												@if (lp.imagePath) {
													<img
														[src]="souvenirImageUrl(lp.imagePath)"
														[alt]="lp.loyaltyProductName"
														class="w-10 h-10 object-contain bg-white rounded border border-gray-200 shrink-0"
													/>
												}
												<div class="flex flex-col gap-0.5 min-w-0">
													<span class="font-medium truncate">
														{{ lp.loyaltyProductName
														}}{{
															lp.paramValue ? ' ' + lp.paramValue : ''
														}}
													</span>
													<span class="text-xs text-blue-600">
														За баллы
													</span>
												</div>
											</div>
											<span class="text-xs text-gray-400">—</span>
											<span class="text-right font-medium">
												{{ lp.price | number: '1.0-0' : 'ru-RU' }} б.
											</span>
											<span class="text-right text-gray-600">—</span>
											<span class="flex items-center justify-end gap-0.5">
												<button
													pButton
													type="button"
													icon="pi pi-minus"
													class="p-button-rounded p-button-text p-button-sm"
													[disabled]="lp.qty <= 1"
													title="Уменьшить"
													(click)="onLoyaltyQtyMinus(lp)"
												></button>
												<input
													type="number"
													class="w-12 h-8 text-center border border-gray-300 rounded text-sm [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
													[value]="lp.qty"
													min="1"
													readonly
												/>
												<button
													pButton
													type="button"
													icon="pi pi-plus"
													class="p-button-rounded p-button-text p-button-sm"
													[disabled]="!canIncreaseLoyaltyQty(lp)"
													title="Увеличить"
													(click)="onLoyaltyQtyPlus(lp)"
												></button>
											</span>
											<span class="text-right font-medium">
												{{ (lp.price * lp.qty) | number: '1.0-0' : 'ru-RU' }}
												б.
											</span>
											<span class="text-right text-xs text-gray-500">
												{{
													lp.srok === 0 ? 'в наличии' : lp.srok > 0 ? lp.srok + ' дн.' : '—'
												}}
											</span>
											<span class="flex justify-end">
												<button
													pButton
													type="button"
													icon="pi pi-trash"
													class="p-button-rounded p-button-text p-button-danger p-button-sm"
													title="Удалить"
													(click)="removeLoyaltyProduct(lp)"
												></button>
											</span>
										</div>
									}

									<!-- Итого и информация о доставке -->
									<div
										class="flex flex-col gap-1 px-4 py-3 bg-gray-50 rounded-b-lg mt-1"
									>
										<div class="flex justify-end gap-4 flex-wrap">
											@if (aviaTotal() > 0) {
												<span
													class="text-sm font-semibold text-gray-700 font-onest"
												>
													Авиа доставка:
													{{ aviaTotal() | number: '1.2-2' : 'ru-RU' }} ₽
												</span>
											}
											<span class="text-sm font-semibold font-onest">
												Итого:
												{{
													activeBasket()!.sum ?? 0
														| number: '1.2-2' : 'ru-RU'
												}}
												₽
											</span>
											@if (basketTotalWeight() > 0) {
												<span class="text-sm font-semibold text-gray-600">
													Вес:
													{{ basketTotalWeight() | number: '1.2-2' }} кг
												</span>
											}
											@if (usedPointsForLoyalty() > 0) {
												<span class="text-sm font-semibold text-blue-600">
													Баллов:
													{{
														usedPointsForLoyalty()
															| number: '1.0-0' : 'ru-RU'
													}}
												</span>
											}
										</div>
										@if (aviaTotal() > 0) {
											<p class="text-xs text-gray-500 text-right mt-0.5">
												В условия стандартной доставки не входит
												авиадоставка. При выборе авиа доставки её стоимость
												указана выше.
											</p>
										}
									</div>
								}
							} @else {
								<p class="text-gray-500">Выберите корзину слева.</p>
							}
						</div>

						<!-- Блок сувениров Wirksam: доступность от суммы Wirksam в активной корзине -->
						@if (activeBasket()) {
							<div class="mt-6">
								<ets-wirksam-souvenirs [totalWirksam]="basketSumWirksam()" />
							</div>
						}
						<!-- Блок товаров за баллы -->
						@if (activeBasket()) {
							<div class="mt-6">
								<ets-loyalty-products-block />
							</div>
						}
					</div>
				</div>
			}
		</div>
	`,
})
export class BasketsPageComponent {
	private readonly accountStore = inject(AccountStore);
	private readonly basketStore = inject(BasketStore);
	private readonly loyaltyStore = inject(LoyaltyStore);

	readonly loading = this.basketStore.loading;
	readonly error = this.basketStore.error;
	readonly baskets = this.basketStore.baskets;
	/** Корзины слева, отсортированные по дате создания (сначала новые). */
	readonly basketsByDate = computed(() => {
		const list = this.baskets();
		return [...list].sort((a, b) => {
			const da = a.dc ? new Date(a.dc).getTime() : 0;
			const db = b.dc ? new Date(b.dc).getTime() : 0;
			return db - da;
		});
	});
	readonly activeBasketId = this.basketStore.activeBasketId;
	readonly activeBasketTitle = this.basketStore.activeBasketTitle;
	readonly activeBasket = this.basketStore.activeBasket;
	readonly accountName = computed(() => this.accountStore.clientName() ?? '—');

	readonly activeOffers = computed(() => this.activeBasket()?.offers ?? []);

	/** Выбранный сувенир для активной корзины (из стора). */
	readonly selectedSouvenir = this.basketStore.selectedSouvenirForActiveBasket;

	/** Товары за баллы для активной корзины. */
	readonly selectedLoyaltyProducts =
		this.basketStore.selectedLoyaltyProductsForActiveBasket;

	/** Сумма баллов по выбранным товарам за баллы. */
	readonly usedPointsForLoyalty = this.basketStore.usedPointsForActiveBasket;

	/** Доступные баллы с учётом выбранных товаров. */
	readonly availablePointsForLoyalty = computed(() => {
		const total = this.loyaltyStore.availablePoints();
		const used = this.usedPointsForLoyalty();
		return Math.max(0, total - used);
	});

	readonly pluralOffers: { [key: string]: string } = {
		one: 'товар',
		few: 'товара',
		many: 'товаров',
		other: 'товаров',
	};

	readonly pluralLoyalty: { [key: string]: string } = {
		one: 'товар за баллы',
		few: 'товара за баллы',
		many: 'товаров за баллы',
		other: 'товаров за баллы',
	};

	/** Сумма по товарам бренда Wirksam в активной корзине (для блока сувениров). */
	readonly basketSumWirksam = computed(() => {
		const basket = this.activeBasket();
		if (!basket?.offers?.length) return 0;
		return basket.offers
			.filter(o => (o.brand ?? '').toLowerCase() === WIRKSAM_BRAND_CODE)
			.reduce((acc, o) => acc + (Number(o.basketItem?.sum) || 0), 0);
	});

	/** Итоговый вес по позициям корзины (кг). Вес без единиц считаем в кг. */
	readonly basketTotalWeight = computed(() => {
		const offers = this.activeOffers();
		let total = 0;
		for (const o of offers) {
			const w = parseWeight(o.weight);
			const qty = o.basketItem?.quantity ?? 0;
			if (w != null && qty > 0) total += w * qty;
		}
		return total;
	});

	/** Сумма доплаты за авиа по направлениям (одна цена на department). */
	readonly aviaTotal = computed(() => {
		const offers = this.activeOffers();
		const byKey = new Map<number, number>();
		for (const o of offers) {
			if (o.basketItem?.avia !== true) continue;
			const aviaPrice = o.delivery?.aviaPrice;
			if (aviaPrice == null || Number(aviaPrice) <= 0) continue;
			const key = o.pricelist?.departmentId ?? o.pricelist?.id;
			if (key != null && !byKey.has(key)) byKey.set(key, Number(aviaPrice));
		}
		return [...byKey.values()].reduce((a, b) => a + b, 0);
	});

	onMakeActive(basket: BasketModel): void {
		this.basketStore.selectBasket(basket);
	}

	/** Удаление активной корзины. */
	async onDeleteBasket(): Promise<void> {
		const basket = this.activeBasket();
		if (!basket?.id) return;
		await this.basketStore.deleteBasket(Number(basket.id));
	}

	removeSouvenir(): void {
		this.basketStore.clearSouvenirSelection();
	}

	removeLoyaltyProduct(lp: LoyaltyProductSelection): void {
		this.basketStore.removeLoyaltyProduct(lp.paramId);
	}

	canIncreaseLoyaltyQty(lp: LoyaltyProductSelection): boolean {
		return this.availablePointsForLoyalty() >= lp.price;
	}

	onLoyaltyQtyPlus(lp: LoyaltyProductSelection): void {
		if (!this.canIncreaseLoyaltyQty(lp)) return;
		this.basketStore.updateLoyaltyProductQty(lp.paramId, lp.qty + 1);
	}

	onLoyaltyQtyMinus(lp: LoyaltyProductSelection): void {
		if (lp.qty <= 1) return;
		this.basketStore.updateLoyaltyProductQty(lp.paramId, lp.qty - 1);
	}

	/** Удаление позиции из корзины (передаём оффер, в сторе — оптимистичное удаление). */
	removeOffer(offer: OfferCalculated): void {
		this.basketStore.removeItemFromBasket(offer);
	}

	/** Кратность для оффера. */
	private multiplicity(offer: OfferCalculated): number {
		return offer.multyQty ?? 1;
	}

	/** Остаток по офферу. */
	private rest(offer: OfferCalculated): number {
		return offer.rest ?? 0;
	}

	/** Минимальное количество (кратность). */
	isMinQuantity(offer: OfferCalculated): boolean {
		const qty = offer.basketItem?.quantity ?? 0;
		const allowed = this.allowedQuantities(offer);
		return allowed.length === 0 || qty <= allowed[0]!;
	}

	/** Достигнут ли максимум по остатку. */
	isMaxQuantity(offer: OfferCalculated): boolean {
		const qty = offer.basketItem?.quantity ?? 0;
		const allowed = this.allowedQuantities(offer);
		return allowed.length === 0 || qty >= allowed[allowed.length - 1]!;
	}

	/** Уменьшить количество в корзине (запрос на бек). */
	onQuantityMinus(offer: OfferCalculated): void {
		const item = offer.basketItem;
		if (!item) return;
		const current = item.quantity ?? 0;
		const newQty = this.getPreviousAllowedQuantity(offer, current);
		if (newQty === current) return;
		this.basketStore.updateBasketItem({
			itemId: Number(item.id),
			price: item.price ?? offer.prices.price,
			qty: newQty,
			avia: item.avia ?? false,
		});
	}

	/** Увеличить количество в корзине (запрос на бек). */
	onQuantityPlus(offer: OfferCalculated): void {
		const item = offer.basketItem;
		if (!item) return;
		const current = item.quantity ?? 0;
		const newQty = this.getNextAllowedQuantity(offer, current);
		if (newQty === current) return;
		this.basketStore.updateBasketItem({
			itemId: Number(item.id),
			price: item.price ?? offer.prices.price,
			qty: newQty,
			avia: item.avia ?? false,
		});
	}

	/** Есть ли у оффера опция авиа-доставки. */
	hasAviaOption(offer: OfferCalculated): boolean {
		const d = offer.delivery;
		return (
			(d?.aviaSrok != null && (d.aviaSrok as number) > 0) ||
			(d?.aviaPrice != null && (d.aviaPrice as number) > 0)
		);
	}

	/** Показывать переключатель авто/авиа: только если есть авиа и авто не 0 дней (не «в наличии»). Как в offer-offers-panel. */
	showDeliverySwitcher(offer: OfferCalculated): boolean {
		const srok = offer.delivery?.srok ?? -1;
		return this.hasAviaOption(offer) && srok !== 0;
	}

	/** Опции переключателя доставки: иконка + срок для авто и авиа. */
	getDeliverySwitcherOptions(
		offer: OfferCalculated,
	): { value: boolean; icon: string; term: string }[] {
		return [
			{ value: false, icon: 'pi pi-truck', term: this.getAutoTerm(offer) },
			{ value: true, icon: 'pi pi-send', term: this.getAviaTerm(offer) },
		];
	}

	/** Текст срока: при srok === 0 — «в наличии», иначе «X дн.» или «—» при отсутствии. Как в offer-offers-panel. */
	getDeliveryTerm(offer: OfferCalculated): string {
		const useAvia = !!offer.basketItem?.avia;
		const d = offer.delivery;
		const srok = useAvia && d?.aviaSrok != null ? (d.aviaSrok as number) : (d?.srok ?? -1);
		if (srok < 0) return '—';
		return srok === 0 ? 'в наличии' : `${srok} дн.`;
	}

	/** Оффер в наличии по выбранному типу доставки (для отображения бейджа как на offer-page). */
	isInStockByTerm(offer: OfferCalculated): boolean {
		return this.getDeliveryTerm(offer) === 'в наличии';
	}

	/** Срок для авто (как в offer-offers-panel). */
	getAutoTerm(offer: OfferCalculated): string {
		const srok = offer.delivery?.srok ?? -1;
		return srok === 0 ? 'в наличии' : `${srok} дн.`;
	}

	/** Срок для авиа (как в offer-offers-panel). */
	getAviaTerm(offer: OfferCalculated): string {
		const s = offer.delivery?.aviaSrok;
		if (s == null) return '—';
		return s === 0 ? 'в наличии' : `${s} дн.`;
	}

	/** Переключение авиа в корзине (обновление на беке). Цена — только базовая; авиа по направлениям учитывается в сумме корзины. */
	onAviaChange(offer: OfferCalculated, avia: boolean): void {
		const item = offer.basketItem;
		if (!item) return;
		const basePrice = offer.prices?.price ?? 0;
		this.basketStore.updateBasketItem({
			itemId: Number(item.id),
			price: basePrice,
			qty: item.quantity ?? 0,
			avia,
		});
	}

	souvenirImageUrl(path: string | null): string {
		if (!path) return '';
		if (path.startsWith('http')) return path;
		const normalized = path.replace(/\\/g, '/').replace(/^\//, '');
		return `/${normalized}`;
	}

	private allowedQuantities(offer: OfferCalculated): number[] {
		const mult = Math.max(1, Math.floor(this.multiplicity(offer)));
		const rest = Math.max(0, Math.floor(this.rest(offer)));
		if (rest <= 0) return [];

		const quantities = new Set<number>();
		for (let qty = mult; qty <= rest; qty += mult) {
			quantities.add(qty);
		}
		quantities.add(rest);

		return [...quantities].sort((a, b) => a - b);
	}

	private getPreviousAllowedQuantity(offer: OfferCalculated, current: number): number {
		const allowed = this.allowedQuantities(offer);
		if (allowed.length === 0) return current;
		const previous = [...allowed].reverse().find(qty => qty < current);
		return previous ?? current;
	}

	private getNextAllowedQuantity(offer: OfferCalculated, current: number): number {
		const allowed = this.allowedQuantities(offer);
		if (allowed.length === 0) return current;
		return allowed.find(qty => qty > current) ?? current;
	}
}
