import { Injectable } from '@nestjs/common';
import { AccountEntity } from '../account/account.entity';
import { OfferFacade } from './offer.facade';
import { OfferCalculatedType } from './offer-calculated.type';
import { BasketEntity } from '../order/basket.entity';
import { ProductEntity } from '../product/product.entity';
import { OfferCalculationService } from './offer-calculation.service';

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
		pricelistIds?: number[],
		inStock?: boolean,
		productIdOnly?: number,
	): Promise<OfferCalculatedType[]> {
		const offers = await this.offerFacade.filter({
			inSale: true,
			crossGroupIdOld: product.crossGroupIdOld,
		});
		const offersCalculated = await this.offerCalculationService.calculatedOffers(
			offers,
			account,
			basket,
			pricelistIds,
			inStock,
			productIdOnly,
		);
		return offersCalculated;
	}
}
