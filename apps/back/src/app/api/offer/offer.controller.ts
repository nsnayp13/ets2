import { Body, Controller, Post } from '@nestjs/common';
import { OfferFacade } from '@ets/service';
import { OfferFilterDto } from './dto/offer-filter.dto';
import { OfferSwagger } from './offer.swagger';

@OfferSwagger.controller()
@Controller('offer')
export class OfferController {
	constructor(private offerFacade: OfferFacade) {}

	@OfferSwagger.filter()
	@Post('filter')
	async filter(@Body() filter: OfferFilterDto): Promise<any> {
		const offers = await this.offerFacade.filter(filter);
		if (offers.length > 0) {
			//return this.offerService.getCalculatedOffers(offers);
		}
		return [];
	}
}
