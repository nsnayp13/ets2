import {
	Controller,
	Post,
	Body,
	UseGuards,
	Request,
	HttpCode,
	HttpStatus,
} from '@nestjs/common';
import { ExtApiAuthGuard } from './ext-api-auth.guard';
import { ExtApiService } from './ext-api.service';
import { AccountEntity } from '@ets/service';
import { ApiRequestDto } from './dto/api-request.dto';
import {
	ExtFindByNumberParamsDto,
	ExtGetOffersParamsDto,
	ExtAddToBasketParamsDto,
	ExtChangeQtyParamsDto,
	ExtRemoveBasketItemParamsDto,
	ExtCreateOrderParamsDto,
} from './dto';

@Controller('ext-api')
@UseGuards(ExtApiAuthGuard)
export class ExtApiController {
	constructor(private readonly extApiService: ExtApiService) {}

	// ─── Offers ───────────────────────────────────────────────────────────────

	@Post('offers/extFindByNumber')
	@HttpCode(HttpStatus.OK)
	async extFindByNumber(
		@Body() body: ApiRequestDto<ExtFindByNumberParamsDto>,
		@Request() req: { account: AccountEntity },
	) {
		return this.extApiService.extFindByNumber(req.account, body.params.query);
	}

	@Post('offers/extGetOffers')
	@HttpCode(HttpStatus.OK)
	async extGetOffers(
		@Body() body: ApiRequestDto<ExtGetOffersParamsDto>,
		@Request() req: { account: AccountEntity },
	) {
		return this.extApiService.extGetOffers(req.account, body.params.key);
	}

	// ─── Basket ───────────────────────────────────────────────────────────────

	@Post('basket/extAddToBasket')
	@HttpCode(HttpStatus.OK)
	async extAddToBasket(
		@Body() body: ApiRequestDto<ExtAddToBasketParamsDto>,
		@Request() req: { account: AccountEntity },
	) {
		return this.extApiService.extAddToBasket(
			req.account,
			body.params.offerKey,
			body.params.qty,
		);
	}

	@Post('basket/extGetBasket')
	@HttpCode(HttpStatus.OK)
	async extGetBasket(@Request() req: { account: AccountEntity }) {
		return this.extApiService.extGetBasket(req.account);
	}

	@Post('basket/extRemoveBasketItem')
	@HttpCode(HttpStatus.OK)
	async extRemoveBasketItem(
		@Body() body: ApiRequestDto<ExtRemoveBasketItemParamsDto>,
		@Request() req: { account: AccountEntity },
	) {
		return this.extApiService.extRemoveBasketItem(req.account, body.params.basketItemKey);
	}

	@Post('basket/extChangeQty')
	@HttpCode(HttpStatus.OK)
	async extChangeQty(
		@Body() body: ApiRequestDto<ExtChangeQtyParamsDto>,
		@Request() req: { account: AccountEntity },
	) {
		return this.extApiService.extChangeQty(
			req.account,
			body.params.basketItemKey,
			body.params.qty,
		);
	}

	@Post('basket/extBasketClear')
	@HttpCode(HttpStatus.OK)
	async extBasketClear(@Request() req: { account: AccountEntity }) {
		return this.extApiService.extBasketClear(req.account);
	}

	@Post('basket/extCreateOrder')
	@HttpCode(HttpStatus.OK)
	async extCreateOrder(
		@Body() body: ApiRequestDto<ExtCreateOrderParamsDto>,
		@Request() req: { account: AccountEntity },
	) {
		return this.extApiService.extCreateOrder(req.account, body.params?.comment ?? '');
	}
}
