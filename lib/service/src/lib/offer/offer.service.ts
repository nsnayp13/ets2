import { Injectable } from '@nestjs/common';
import { OfferEntity } from './offer.entity';
import { AccountEntity } from '../account/account.entity';
import { OfferFacade } from './offer.facade';
import { OfferCalculatedType } from './offer-calculated.type';
import { BasketEntity } from '../order/basket.entity';
import { ProductEntity } from '../product/product.entity';
import { OfferCalculationService } from './offer-calculation.service';
import { Loaded } from '@mikro-orm/core';

@Injectable()
export class OfferService {
	constructor(
		private offerFacade: OfferFacade,
		private offerCalculationService: OfferCalculationService,
	) {}

	async getCalculatedOffers(
		product: ProductEntity,
		account: AccountEntity,
		basket: BasketEntity | null,
	): Promise<OfferCalculatedType[]> {
		const offers = await this.offerFacade.filter({
			inSale: true,
			crossGroupIdOld: product.crossGroupIdOld,
		});
		const offersCalculated = await this.calculatedOffers(offers, account, basket);
		return offersCalculated;
	}

	async calculatedOffers(
		offers: Loaded<OfferEntity, 'product.brand' | 'priceList.department'>[],
		acc: AccountEntity,
		basket: BasketEntity | null,
	): Promise<OfferCalculatedType[]> {
		return this.offerCalculationService.calculatedOffers(offers, acc, basket);
	}
}
