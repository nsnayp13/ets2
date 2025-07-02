import { Injectable } from '@nestjs/common';
import { EntityRepository } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { OfferEntity } from './offer.entity';
import { PartnerMapEntity } from '../testEntity/partner-map.entity';
import { DiscountBrandEntity } from '../entity/discount-brand.entity';
import { AccountEntity } from '../account/account.entity';
import { OfferQb } from './offer.qb';
import { OfferFilterType } from './offer-filter.type';
import { OfferCalculatedType } from './offer-calculated.type';
import { BasketEntity } from '../order/basket.entity';
import { ItemEntity } from '../order/item.entity';
import { ProductEntity } from '../product/product.entity';
import { HitService } from '../hit/hit.service';
import { LoyaltyService } from '../loyalty/loyalty.service';
import { ProductPriceEntity } from '../entity/product-price.entity';
import { OfferCalculationService } from './offer-calculation.service';

@Injectable()
export class OfferService {
	constructor(
		@InjectRepository(OfferEntity) private offerRepo: EntityRepository<OfferEntity>,
		@InjectRepository(PartnerMapEntity)
		private partnerMapRepo: EntityRepository<PartnerMapEntity>,
		@InjectRepository(DiscountBrandEntity)
		private discountBrandRepo: EntityRepository<DiscountBrandEntity>,
		@InjectRepository(AccountEntity) private accountRepo: EntityRepository<AccountEntity>,
		private offerQb: OfferQb,
		@InjectRepository(ItemEntity) private itemRepo: EntityRepository<ItemEntity>,
		private hitService: HitService,
		private loyaltyService: LoyaltyService,
		@InjectRepository(ProductPriceEntity)
		private productPriceRepo: EntityRepository<ProductPriceEntity>,
		private offerCalculationService: OfferCalculationService,
	) {}

	/**
	 * @description @description Поиск `OfferEntity`
	 * @return ids `number[]`
	 * */
	async filterIds(filter: OfferFilterType): Promise<number[]> {
		const offerQb = this.offerQb.create();
		const offerIds = (await offerQb.filter(filter).qb.select('id')).map(o => o.id);
		return offerIds;
	}

	async getCalculatedOffers(
		product: ProductEntity,
		account: AccountEntity,
		basket: BasketEntity | null,
	): Promise<OfferCalculatedType[]> {
		const offers = await this.filter({
			inSale: true,
			crossGroupIdOld: product.crossGroupIdOld,
		});
		const offersCalculated = await this.calculatedOffers(offers, account, basket);
		offersCalculated.sort((a, b) => {
			// Сначала сравниваем по сроку
			if (a.srok !== b.srok) {
				return a.srok - b.srok; // Меньший срок идет первым
			}
			// Если сроки равны, сравниваем по цене
			return a.priceCalculated - b.priceCalculated; // Меньшая цена идет первой
		});
		return offersCalculated;
	}

	/**
	 * @description @description Поиск OfferEntity
	 * */
	async filter(filter: OfferFilterType): Promise<OfferEntity[]> {
		const offerIds = await this.filterIds(filter);
		const offers = await this.offerRepo.find(
			{
				id: { $in: offerIds },
			},
			{
				populate: ['product.brand', 'priceList.department'],
			},
		);
		return offers;
	}

	async calculatedOffers(
		offers: OfferEntity[],
		acc: AccountEntity,
		basket: BasketEntity | null,
	): Promise<OfferCalculatedType[]> {
		const offerIds = offers.map(o => o.id);
		const productIds = offers.map(o => o.product.id);
		const [itemsBasket, specialPriceProducts, rivalPrices] = await Promise.all([
			basket && offerIds.length
				? this.itemRepo.find(
						{
							basket,
							offer: { id: { $in: offerIds } },
							status: { code: 'B.' },
						},
						{ populate: ['offer'] },
					)
				: [],
			this.productPriceRepo.find(
				{
					product: { id: { $in: productIds } },
					typeId: 8,
				},
				{ populate: ['product'] },
			),
			this.getRivalOffersByProductIds(productIds),
		]);
		return this.offerCalculationService.calculatedOffers(
			offers,
			acc,
			basket,
			itemsBasket,
			rivalPrices,
			specialPriceProducts,
		);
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
