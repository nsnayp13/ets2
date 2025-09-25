import { Controller, Get, UseGuards } from '@nestjs/common';
import { LoyaltyService } from '@ets/service';
import { LoyaltyReportStatDto } from './dto/loyalty-report-stat.dto';
import { AccountCtx } from '../../decorators/context.decorator';
import { AccountEntity } from '@ets/service';
import { AuthGuard } from '../../guards/auth.guard';
import { LoyaltySwagger } from './swagger/loyalty.swagger';

@LoyaltySwagger.controller()
@Controller('loyalty')
// @UseGuards(AuthGuard)
export class LoyaltyController {
	constructor(private readonly loyaltyService: LoyaltyService) {}

	@LoyaltySwagger.reportStat()
	@Get('report_stat')
	async reportStat(@AccountCtx() _account: AccountEntity): Promise<LoyaltyReportStatDto[]> {
		return await this.loyaltyService.getReportStat();
	}

	@LoyaltySwagger.productWirksam()
	@UseGuards(AuthGuard)
	@Get('product_wirksam')
	async productWirksam(@AccountCtx() account: AccountEntity): Promise<any[]> {
		return await this.loyaltyService.productWirksam(account);
	}
}
