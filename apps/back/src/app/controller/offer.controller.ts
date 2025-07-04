import { ApiBody, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Post } from '@nestjs/common';
import { OfferFacade, OfferFilterDto } from '@ets/service';

@ApiTags('offer')
@Controller('offer')
export class OfferController {
	constructor(private offerFacade: OfferFacade) {}

	@ApiResponse({
		status: 201,
		description: 'Поиск предложений по фильтру',
		type: String,
		isArray: true,
	})
	@ApiBody({
		type: OfferFilterDto,
		description: 'Фильтр',
	})
	@Post('filter')
	async filter(@Body() filter: OfferFilterDto): Promise<any> {
		const offers = await this.offerFacade.filter(filter);
		if (offers.length > 0) {
			//return this.offerService.getCalculatedOffers(offers);
		}
		return [];
	}
}
