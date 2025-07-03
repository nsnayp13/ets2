import { Injectable } from '@nestjs/common';
import { AccountEntity } from '../account/account.entity';
import { OfferEntity } from './offer.entity';
import { BasketEntity } from '../order/basket.entity';
import { OfferCalculatedType } from './offer-calculated.type';
import { EntityRepository } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { LoyaltyService } from '../loyalty/loyalty.service';
import { ItemService } from '../order/item.service';
import { AccountDiscountService } from '../account/account-discount.service';
import { DepartmentService } from '../department/department.service';
import { ProductPriceRepository } from '../product/price/product-price.repository';

@Injectable()
export class OfferCalculationService {
	constructor(
		@InjectRepository(OfferEntity)
		private offerRepo: EntityRepository<OfferEntity>,
		private productPriceRepo: ProductPriceRepository,
		private loyaltyService: LoyaltyService,
		private itemService: ItemService,
		private accountDiscountService: AccountDiscountService,
		private departmentService: DepartmentService,
	) {}

	async calculatedOffers(
		offers: OfferEntity[],
		account: AccountEntity,
		basket: BasketEntity | null,
	): Promise<OfferCalculatedType[]> {
		const offerIds = offers.map(o => o.id);
		const productIds = offers.map(o => o.product.id);

		const itemsBasketPromise = this.itemService.getItemsInBasketByOfferIds(basket, offerIds);
		const specialPriceProductsPromise =
			this.productPriceRepo.getSpecialPriceProducts(productIds);
		const rivalPricesPromise = this.getRivalOffersByProductIds(productIds);
		const accountDiscountsPromise = this.accountDiscountService.getAccountDiscounts(account);
		const partnerMapsPromise = this.departmentService.getDepartmentMapByIds();
		const loyaltyInfoPromise = this.loyaltyService.getLoyaltyInfo(account);
		const ourPriceListIdsPromise = this.departmentService.getOurPriceListIds();

		const [
			itemsBasket,
			specialPriceProducts,
			rivalPrices,
			accountDiscounts,
			partnerMaps,
			loyaltyInfo,
			ourPriceListIds,
		] = await Promise.all([
			itemsBasketPromise,
			specialPriceProductsPromise,
			rivalPricesPromise,
			accountDiscountsPromise,
			partnerMapsPromise,
			loyaltyInfoPromise,
			ourPriceListIdsPromise,
		]);

		const { loyalty, brandRates } = loyaltyInfo;

		const basketItemsMap = new Map(itemsBasket.map(i => [i.offer.id, i]));
		const discountBrandMap = new Map(accountDiscounts.map(d => [d.brand.id, d]));
		const specialPriceMap = new Map(specialPriceProducts.map(p => [p.product.id, p]));
		const rivalPricesMap = new Map<number, OfferEntity[]>();
		rivalPrices.forEach(p => {
			if (!rivalPricesMap.has(p.product.id)) rivalPricesMap.set(p.product.id, []);
			rivalPricesMap.get(p.product.id)?.push(p);
		});

		return offers
			.map<OfferCalculatedType | null>(o => {
				const basketItem = basket ? basketItemsMap.get(o.id) : null;
				const vector = partnerMaps.find(
					p =>
						p.to.id === account.clientAccount.client.department.id &&
						p.from.id === o.priceList.department.id,
				);
				const discountBrand = discountBrandMap.get(o.product.brand.id);
				let priceCalculated = Math.round(
					o.price * (vector?.coef ?? 1) * (discountBrand?.discount?.coef ?? 1),
				);
				const specialPrice = specialPriceMap.get(o.product.id)?.price ?? null;
				const rivalPricesArr = rivalPricesMap.get(o.product.id) ?? [];
				const minPrice = o.minPrice ?? 0;

				// --- Коррекция по складу ---
				const isOurSklad = ourPriceListIds.includes(o.priceList.id);
				let ourSkladOffer: OfferEntity | undefined;
				if (!isOurSklad) {
					// ищем наш оффер по этому продукту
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

				// --- minPrice ---
				if (minPrice > 0) {
					priceCalculated = Math.max(priceCalculated, minPrice);
				}

				// --- hideCheap ---
				if (account.hideCheap && priceCalculated <= (account.hideCheapValue ?? 0)) {
					return null;
				}

				// --- loyalty balls ---
				let loyaltyScope = 0;
				if (isOurSklad && loyalty && brandRates) {
					loyaltyScope = this.loyaltyService.calculateLoyaltyScope(
						priceCalculated,
						o.product.brand,
						loyalty,
						brandRates,
					);
				}

				return {
					id: o.id,
					productId: o.product.id,
					name: o.name,
					brand: o.product.brand.code,
					crossGroupId: o.product?.crossGroup?.id,
					price: o.price,
					priceCalculated,
					srok: vector?.srok ?? 0,
					multyQty: o.multQtySale ?? 1,
					delivery: {
						srok: vector?.srok ?? 0,
						aviaSrok: vector?.airTimeframe ?? 0,
						aviaPrice: vector?.airPrice ?? 0,
					},
					prices: {
						price: o.price,
						specialPrice,
						rivalPrices: rivalPricesArr.map(p => ({
							name: p.priceList.name,
							price: p.price,
						})),
					},
					pricelist: {
						id: o.priceList.id,
						isEts: isOurSklad,
						probability: o.priceList.deliveryProb,
						name: o.priceList.name,
						shortName: isOurSklad ? 'ЕТС' : 'ПС',
					},
					rest: o.rest,
					priceListId: o.priceList.id,
					inSale: o.priceList.status === 'Wk' && o.isActual === true && o.rest > 0,
					loyaltyScope,
					basketItem: basketItem
						? {
								id: basketItem.id,
								quantity: basketItem.qty,
								productId: basketItem.offer.product.id.toString(),
								name: basketItem.offer.name,
								price: basketItem.price,
								sum: basketItem.price * (basketItem.qty || 0),
							}
						: null,
				};
			})
			.filter(Boolean) as OfferCalculatedType[];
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
