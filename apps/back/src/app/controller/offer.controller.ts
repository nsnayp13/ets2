import {ApiBody, ApiResponse, ApiTags} from "@nestjs/swagger";
import {Body, Controller, Post} from "@nestjs/common";
import {OfferService} from "../service/offer/offer.service";
import {OfferFilterDto} from "../service/offer/offer-filter.dto";

@ApiTags('offer')
@Controller('offer')
export class OfferController {
  constructor(
    private offerService: OfferService
  ) {
  }

  @ApiResponse({
    status: 201,
    description: 'Поиск предложений по фильтру',
    type: String,
    isArray: true
  })
  @ApiBody({
    type: OfferFilterDto,
    description: 'Фильтр',
  })
  @Post('filter')
  async filter(@Body() filter: OfferFilterDto): Promise<any> {
    const offers = await this.offerService.filter(filter);
    if (offers.length > 0) {
      return this.offerService.getCalculatedOffers(offers);
    }
    return [];
  }

}
