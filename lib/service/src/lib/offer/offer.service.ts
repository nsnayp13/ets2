import { Injectable } from '@nestjs/common';
import { AccountEntity } from '../account/account.entity';
import { OfferFacade } from './offer.facade';
import { OfferCalculatedType } from './offer-calculated.type';
import { BasketEntity } from '../order/basket.entity';
import { ProductEntity } from '../product/product.entity';
import { OfferCalculationService } from './offer-calculation.service';

interface GetCalculatedOffersParams {
	product: ProductEntity;
	account: AccountEntity;
	basket?: BasketEntity;
	pricelistIds?: number[];
	inStock?: boolean;
	productIdOnly?: number;
	hitId?: number;
}

@Injectable()
export class OfferService {
	constructor(
		private offerFacade: OfferFacade,
		private offerCalculationService: OfferCalculationService,
	) {}

	async getCalculatedOffers(params: GetCalculatedOffersParams): Promise<OfferCalculatedType[]> {
		const { product, account, basket, pricelistIds, inStock, productIdOnly, hitId } = params;

		const offers = await this.offerFacade.filter({
			inSale: true,
			crossGroupIdOld: product.crossGroupIdOld,
			priceListTypeIds: [1, 2], // Фильтр по типам прайс-листов как в Symfony
			onlyLimitedOffers: account.onlyLimitedOffers ?? false, // Фильтр для ограниченных клиентов
		});
		const offersCalculated = await this.offerCalculationService.calculatedOffers({
			offers,
			account,
			basket,
			pricelistIds,
			inStock,
			productIdOnly,
			hitId,
		});
		return offersCalculated;
	}
}
