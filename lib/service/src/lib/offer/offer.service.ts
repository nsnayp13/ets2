import { Injectable } from '@nestjs/common';
import { EntityRepository } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { OfferEntity } from './offer.entity';
import { AccountEntity } from '../account/account.entity';
import { OfferQb } from './offer.qb';
import { OfferFilterType } from './offer-filter.type';
import { OfferCalculatedType } from './offer-calculated.type';
import { BasketEntity } from '../order/basket.entity';
import { ProductEntity } from '../product/product.entity';
import { OfferCalculationService } from './offer-calculation.service';

@Injectable()
export class OfferService {
	constructor(
		@InjectRepository(OfferEntity) private offerRepo: EntityRepository<OfferEntity>,
		private offerQb: OfferQb,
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
		return this.offerCalculationService.calculatedOffers(offers, acc, basket);
	}
}
