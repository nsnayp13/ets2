import { ApiBody, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Post } from '@nestjs/common';
import { OfferService, OfferFilterDto } from '@ets/service';

@ApiTags('offer')
@Controller('offer')
export class OfferController {
	constructor(private offerService: OfferService) {}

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
		const offers = await this.offerService.offerFacade.filter(filter);
		if (offers.length > 0) {
			//return this.offerService.getCalculatedOffers(offers);
		}
		return [];
	}
}
