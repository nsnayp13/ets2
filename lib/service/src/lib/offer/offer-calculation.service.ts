import { Injectable } from '@nestjs/common';
import { PartnerMapEntity } from '../testEntity/partner-map.entity';
import { DiscountBrandEntity } from '../entity/discount-brand.entity';
import { AccountEntity } from '../account/account.entity';
import { OfferEntity } from './offer.entity';
import { BasketEntity } from '../order/basket.entity';
import { ItemEntity } from '../order/item.entity';
import { OfferCalculatedType } from './offer-calculated.type';
import { EntityRepository } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { ProductPriceEntity } from '../entity/product-price.entity';
import { LoyaltyService } from '../loyalty/loyalty.service';

@Injectable()
export class OfferCalculationService {
	constructor(
		@InjectRepository(PartnerMapEntity)
		private partnerMapRepo: EntityRepository<PartnerMapEntity>,
		@InjectRepository(DiscountBrandEntity)
		private discountBrandRepo: EntityRepository<DiscountBrandEntity>,
		@InjectRepository(AccountEntity)
		private accountRepo: EntityRepository<AccountEntity>,
		@InjectRepository(ProductPriceEntity)
		private productPriceRepo: EntityRepository<ProductPriceEntity>,
		private loyaltyService: LoyaltyService,
	) {}

	async calculatedOffers(
		offers: OfferEntity[],
		acc: AccountEntity,
		basket: BasketEntity | null,
		itemsBasket: ItemEntity[],
		rivalPrices: OfferEntity[],
		specialPriceProducts: ProductPriceEntity[],
	): Promise<OfferCalculatedType[]> {
		const partnerMaps = await this.partnerMapRepo.findAll({ populate: ['to', 'from'] });
		const account = await this.accountRepo.findOneOrFail(acc.id, {
			populate: ['clientAccount.client.department'],
		});
		const { loyalty, brandRates } = await this.loyaltyService.getLoyaltyInfo(account);

		return offers.map<OfferCalculatedType>(o => {
			const basketItem = basket ? itemsBasket.find(item => item.offer.id === o.id) : null;
			const vector = partnerMaps.find(
				p =>
					p.to.id === account.clientAccount.client.department.id &&
					p.from.id === o.priceList.department.id,
			);
			// discountBrandRepo должен быть вызван заранее и передан сюда, чтобы не было циклов
			// const discountBrand = accountDiscounts.find(d => d.brand.id === o.product.brand.id);
			// Для простоты discountBrand можно тоже передавать как параметр
			// priceCalculated и остальное считаем как раньше
			const priceCalculated = Math.round(
				o.price * (vector?.coef ?? 1) /* * (discountBrand?.discount?.coef ?? 1)*/,
			);
			const loyaltyScope = loyalty
				? this.loyaltyService.calculateLoyaltyScope(
						priceCalculated,
						o.product.brand,
						loyalty,
						brandRates,
					)
				: null;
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
					specialPrice:
						specialPriceProducts.find(p => p.product.id === o.product.id)?.price ??
						null,
					rivalPrices: rivalPrices
						.filter(p => p.product.id === o.product.id)
						.map(p => ({
							name: p.priceList.name,
							price: p.price,
						})),
				},
				pricelist: {
					id: o.priceList.id,
					isEts: true,
					probability: o.priceList.deliveryProb,
					name: o.priceList.name,
					shortName: 'ЕТС',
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
		});
	}
}
