import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { LoyaltyService, LoyaltyReportStatDto } from '@ets/service';
import { AccountCtx } from '../decorators/context.decorator';
import { AccountEntity } from '@ets/service';
import { AuthGuard } from '../guards/auth.guard';

@ApiTags('Loyalty')
@Controller('loyalty')
// @UseGuards(AuthGuard)
export class LoyaltyController {
	constructor(private readonly loyaltyService: LoyaltyService) {}

	@Get('report_stat')
	@ApiOperation({ summary: 'Статистика по остаткам и заказам сувенирки за последние полгода' })
	@ApiResponse({ status: 200, description: 'Статистика получена', type: [LoyaltyReportStatDto] })
	async reportStat(@AccountCtx() _account: AccountEntity): Promise<LoyaltyReportStatDto[]> {
		return await this.loyaltyService.getReportStat();
	}
	@ApiBearerAuth()
	@UseGuards(AuthGuard)
	@Get('product_wirksam')
	@ApiOperation({ summary: 'Получение продуктов Wirksam для клиента' })
	@ApiResponse({ status: 200, description: 'Продукты Wirksam получены' })
	async productWirksam(@AccountCtx() account: AccountEntity): Promise<any[]> {
		return await this.loyaltyService.productWirksam(account);
	}
}
