import { Controller, ForbiddenException, Get, Req, UseGuards } from '@nestjs/common';
import { LoyaltyService } from '@ets/service';
import { LoyaltyReportStatDto } from './dto/loyalty-report-stat.dto';
import { AccountCtx } from '../../decorators/context.decorator';
import { AccountEntity } from '@ets/service';
import { AuthGuard } from '../../guards/auth.guard';
import { LoyaltySwagger } from './swagger/loyalty.swagger';
import { Role } from '../../enums/role.enum';

@LoyaltySwagger.controller()
@Controller('loyalty')
@UseGuards(AuthGuard)
export class LoyaltyController {
	constructor(private readonly loyaltyService: LoyaltyService) {}

	@LoyaltySwagger.reportStat()
	@Get('report_stat')
	async reportStat(
		@AccountCtx() _account: AccountEntity,
		@Req() req: { componentRightsKeys?: string[]; role?: Role },
	): Promise<LoyaltyReportStatDto[]> {
		const keys = req?.componentRightsKeys ?? [];
		if (!keys.includes('souvenirReportAccess')) {
			throw new ForbiddenException('Нет доступа к отчёту по наличию сувенирки');
		}
		const role = req?.role;
		if (role !== Role.MANAGER && role !== Role.ADMIN) {
			throw new ForbiddenException('Доступ только для роли менеджера');
		}
		return await this.loyaltyService.getReportStat();
	}

	@LoyaltySwagger.productWirksam()
	@UseGuards(AuthGuard)
	@Get('product_wirksam')
	async productWirksam(@AccountCtx() account: AccountEntity): Promise<any[]> {
		return await this.loyaltyService.productWirksam(account);
	}
}
