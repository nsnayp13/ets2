import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityRepository } from '@mikro-orm/postgresql';
import { OfferCalculatedType } from './offer-calculated.type';
import { OfferEntity } from './offer.entity';
import type { ProductDimensions } from '../product/product.entity';
import { AccountEntity } from '../account/account.entity';
import { BasketEntity } from '../order/basket.entity';
import { ProductPriceRepository } from '../product/price/product-price.repository';
import { LoyaltyService } from '../loyalty/loyalty.service';
import { ItemService } from '../item/item.service';
import { DiscountBrandRepository } from '../entity/discount-brand.repository';
import { DepartmentService } from '../department/department.service';
import { BasketItemActualityService } from '../order/basket-item-actuality.service';

function normalizedProductDimensions(
	d: ProductDimensions | null | undefined,
): ProductDimensions | null {
	if (d == null) return null;
	const width = d.width ?? null;
	const height = d.height ?? null;
	const depth = d.depth ?? null;
	if (width == null && height == null && depth == null) return null;
	return { width, height, depth };
}

interface CalculatedOffersParams {
	offers: OfferEntity[];
	account: AccountEntity;
	basket?: BasketEntity;
	pricelistIds?: number[];
	inStock?: boolean;
	productIdOnly?: number;
	hitId?: number;
}

@Injectable()
export class OfferCalculationService {
	constructor(
		@InjectRepository(OfferEntity)
		private offerRepo: EntityRepository<OfferEntity>,
		private productPriceRepo: ProductPriceRepository,
		private loyaltyService: LoyaltyService,
		private itemService: ItemService,
		private discountBrandRepository: DiscountBrandRepository,
		private departmentService: DepartmentService,
		private basketItemActualityService: BasketItemActualityService,
	) {}

	/**
	 * Рассчитывает предложения с учётом всех факторов:
	 * - скидки по бренду, спец. цены, партнёрские коэффициенты
	 * - минимальная цена, скрытие дешёвых, баллы лояльности
	 * - коррекция по складу, сортировка по сроку и цене
	 */
	async calculatedOffers(params: CalculatedOffersParams): Promise<OfferCalculatedType[]> {
		const { offers, account, basket, pricelistIds, inStock, productIdOnly, hitId } = params;

		// 1. Собираем id для массовых запросов
		const offerIds = offers.map(o => o.id);
		const productIds = offers.map(o => o.product.id);

		// 2. Параллельно подгружаем все необходимые данные для расчёта офферов
		const [
			itemsBasket, // Товары в корзине пользователя
			specialPriceProducts, // Спец. цены на продукты
			rivalPrices, // Цены конкурентов по этим продуктам
			accountDiscounts, // Скидки по бренду для аккаунта
			departmentMaps, // Карта партнёрских коэффициентов и сроков
			loyaltyInfo, // Информация о лояльности пользователя
			ourPriceListIds, // Список id наших прайс-листов (складов)
		] = await Promise.all([
			this.itemService.getItemsInBasketByOfferIds(basket || null, offerIds),
			this.productPriceRepo.getSpecialPriceProducts(productIds),
			this.getRivalOffersByProductIds(productIds),
			this.discountBrandRepository.getAccountDiscounts(account),
			this.departmentService.getDepartmentMapByIds(),
			this.loyaltyService.getLoyaltyInfo(account),
			this.departmentService.getOurPriceListIds(),
		]);

		// 3. Преобразуем массивы в Map для быстрого доступа по id
		const basketItemsMap = new Map(itemsBasket.map(i => [i.offer.id, i]));
		const discountBrandMap = new Map(accountDiscounts.map(d => [d.brand.id, d]));
		const specialPriceMap = new Map(specialPriceProducts.map(p => [p.product.id, p]));
		const rivalPricesMap = new Map<number, OfferEntity[]>();
		rivalPrices.forEach(p => {
			if (!rivalPricesMap.has(p.product.id)) rivalPricesMap.set(p.product.id, []);
			rivalPricesMap.get(p.product.id)?.push(p);
		});

		const department = account.client?.department ?? account.branch;
		if (!department) {
			throw new Error('Account department not found');
		}

		// 4. Основной цикл по офферам: рассчитываем каждое предложение
		const result = offers
			.map<OfferCalculatedType | null>(o => {
				// --- Достаём товар из корзины, если есть ---
				const basketItem = basket ? basketItemsMap.get(o.id) : null;

				// --- Находим партнёрский коэффициент и срок доставки ---
				const vector = departmentMaps.find(
					p => p.to.id === department.id && p.from.id === o.priceList.department.id,
				);

				// --- Основная скидка клиента (как в Symfony) ---
				// Сначала берем основную скидку из discountType клиента или дефолт 1.8
				let discountCommon = account.discountType?.coef ?? 1.8;
				if (!discountCommon) {
					discountCommon = 1.8; // Дефолт как в Symfony
				}

				// --- Находим скидку по бренду ---
				const discountBrand = discountBrandMap.get(o.product.brand.id);
				// Если есть скидка по бренду, она заменяет основную (как в Symfony)
				let discountCoef = discountBrand?.discount?.coef ?? discountCommon;

				// --- WIRKSAM сцепление: особая скидка для сцепления ---
				if (o.product.groupId === 6 && o.product.brand.id === 344903) {
					const discountByWS = accountDiscounts.find(d => d.brand.id === 358828);
					if (discountByWS) {
						discountCoef = discountByWS.discount?.coef ?? discountCoef;
					}
				}

				// --- Определяем наш ли склад через localPrice из department ---
				// Наш склад = прайс-лист является localPrice у какого-либо department
				const isOurSklad = ourPriceListIds.includes(o.priceList.id);

				// --- discountForPosition: если не наш склад и discountCoef < 1, то = 1 ---
				const discountForPosition = !isOurSklad && discountCoef < 1 ? 1 : discountCoef;

				// --- Расчёт итоговой цены с учётом коэффициентов и скидок ---
				let priceCalculated = o.price * (vector?.coef ?? 1) * discountForPosition;

				// --- Спец. цена, если есть ---
				const specialPrice = specialPriceMap.get(o.product.id)?.price ?? null;

				// --- Цены конкурентов ---
				const rivalPricesArr = rivalPricesMap.get(o.product.id) ?? [];

				// --- Минимальная цена для оффера ---
				const minPrice = o.minPrice ?? 0;

				// --- Коррекция по складу: если не наш склад, подтягиваем цену с нашего склада ---
				let ourSkladOffer: OfferEntity | undefined;
				if (!isOurSklad) {
					ourSkladOffer = offers.find(
						off =>
							off.product.id === o.product.id &&
							ourPriceListIds.includes(off.priceList.id),
					);
					if (ourSkladOffer) {
						const ourMinPrice = ourSkladOffer.minPrice ?? ourSkladOffer.price;
						priceCalculated = Math.max(
							priceCalculated,
							ourMinPrice,
							ourSkladOffer.price,
						);
					}
				}

				// --- Применяем minPrice и округляем (как в Symfony) ---
				// В Symfony: если minPrice > priceCalculated, то ceil(minPrice), иначе ceil(priceCalculated)
				if (minPrice > 0 && minPrice > priceCalculated) {
					priceCalculated = Math.ceil(minPrice);
				} else {
					priceCalculated = Math.ceil(priceCalculated);
				}

				// --- Скрываем дешёвые позиции, если включено в аккаунте ---
				if (account.hideCheap && priceCalculated <= (account.hideCheapValue ?? 0)) {
					return null;
				}

				// --- Расчёт баллов лояльности: только для наших складов ---
				let loyaltyScope = 0;
				if (isOurSklad && loyaltyInfo.loyalty && loyaltyInfo.brandRates) {
					loyaltyScope = this.loyaltyService.calculateLoyaltyScope(
						priceCalculated,
						o.product.brand,
						loyaltyInfo.loyalty,
						loyaltyInfo.brandRates,
					);
				}

				// --- Проверка актуальности позиции в корзине (24 часа) ---
				let isActual = false;
				let basketPrice = undefined;
				let finalQty = basketItem?.qty ?? 0;
				const multQty = o.multQtySale ?? 1;
				if (basketItem) {
					isActual = this.basketItemActualityService.isActual(basketItem.dateCreate);
					finalQty = this.basketItemActualityService.getFinalQty(basketItem.qty, multQty);
					basketPrice = isActual ? basketItem.price : priceCalculated;
				}

				// --- Округляем количество товара в корзине до кратности multQtySale ---
				if (finalQty >= multQty) {
					const mainPart = Math.floor(finalQty / multQty) * multQty;
					const rest = finalQty % multQty;
					finalQty = mainPart + (rest > 0 ? rest : 0);
				}

				// --- Формируем итоговый объект предложения ---
				return <OfferCalculatedType>{
					id: o.id,
					productId: o.product.id,
					name: o.name,
					brand: o.product.brand.code,
					crossGroupId: o.product?.crossGroup?.id,
					multyQty: o.multQtySale ?? 1,
					delivery: {
						srok: vector
							? vector.srok + (o.priceList.deliveryDays ?? 0)
							: (o.priceList.deliveryDays ?? 0),
						aviaSrok:
							vector?.airActive && vector.airTimeframe
								? vector.airTimeframe + (o.priceList.deliveryDays ?? 0)
								: 0,
						aviaPrice: vector?.airActive && vector.airPrice ? vector.airPrice : 0,
					},
					prices: {
						priceOrigin: o.price,
						price: priceCalculated,
						specialPrice,
						rivalPrices: rivalPricesArr.map(p => ({
							name: p.priceList.name,
							price: p.price,
						})),
					},
					pricelist: {
						id: o.priceList.id,
						departmentId: o.priceList.department?.id ?? null,
						isEts: isOurSklad,
						probability: o.priceList.deliveryProb,
						name: o.priceList.name,
						shortName: isOurSklad ? ('ЕТС '+o.priceList.department?.title) : 'Партнерская сеть',
					},
					rest: o.rest,
					inSale:
						o.priceList.status === 'Wk' &&
						o.isActual === true &&
						o.rest > 0 &&
						o.price > 0,
					isActual: o.isActual,
					loyaltyScope,
					// basketItem только для GET_BASKETS (когда basket передан). Для каталога (productOffer/offersCalculated) — overlay на фронте
					basketItem:
						basket && basketItem && finalQty > 0
							? {
									id: basketItem.id,
									quantity: finalQty,
									productId: basketItem.offer.product.id,
									name: basketItem.offer.name,
									price: basketPrice,
									sum: basketPrice * finalQty,
									dateCreate: basketItem.dateCreate,
									isActual,
									avia: basketItem.avia,
									hitId: basketItem.hit?.id,
								}
							: undefined,
					oem: o.product.oem,
					weight: o.product.weight ?? o.weight,
					dimensions: normalizedProductDimensions(o.product.dimensions),
					hitId,
				};
			})
			.filter(Boolean) as OfferCalculatedType[];

		// 5. Сортировка: сначала по сроку, затем по цене
		result.sort((a, b) => {
			if (a.delivery.srok !== b.delivery.srok) {
				return a.delivery.srok - b.delivery.srok;
			}
			return a.prices.price - b.prices.price;
		});

		// 6. Возвращаем итоговый массив предложений

		// --- Фильтрация по новым параметрам ---
		let filteredResult = result;
		if (pricelistIds && pricelistIds.length > 0) {
			filteredResult = filteredResult.filter(offer =>
				pricelistIds.includes(offer.pricelist.id),
			);
		}
		if (typeof inStock === 'boolean') {
			filteredResult = filteredResult.filter(offer =>
				inStock ? offer.delivery.srok === 0 : offer.delivery.srok > 0,
			);
		}
		if (typeof productIdOnly === 'number') {
			filteredResult = filteredResult.filter(offer => offer.productId === productIdOnly);
		}

		return filteredResult;
	}

	private async getRivalOffersByProductIds(productIds: number[]): Promise<OfferEntity[]> {
		const rivalIds = [315, 530, 523, 522, 501, 524, 594, 280, 299, 543, 421, 407, 460];
		return this.offerRepo.find(
			{
				product: { id: { $in: productIds } },
				priceList: { id: { $in: rivalIds } },
			},
			{ populate: ['product', 'priceList'] },
		);
	}
}
