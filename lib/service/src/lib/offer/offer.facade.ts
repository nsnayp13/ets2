import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { OfferEntity } from './offer.entity';
import { OfferQb } from './offer.qb';
import { OfferRepository } from './offer.repository';
import { OfferFilterInterface } from './offer.interface';
import { Loaded } from '@mikro-orm/core';

@Injectable()
export class OfferFacade {
	constructor(
		@InjectRepository(OfferEntity) private offerRepo: OfferRepository,
		private offerQb: OfferQb,
	) {}

	/**
	 * @description Поиск `OfferEntity` - только id
	 */
	async filterIds(filter: OfferFilterInterface): Promise<number[]> {
		const offerQb = this.offerQb.create();
		const offerIds = (await offerQb.filter(filter).qb.select('id')).map(o => o.id);
		return offerIds;
	}

	/**
	 * @description Поиск OfferEntity с populate
	 */
	async filter(
		filter: OfferFilterInterface,
	): Promise<Loaded<OfferEntity, 'product.brand' | 'priceList.department'>[]> {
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
}
