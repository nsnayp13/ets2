import { Resolver, Query, Args } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { LoyaltyService, AccountEntity } from '@ets/service';
import { LoyaltyReportStatDto } from './dto/loyalty-report-stat.dto';
import { LoyaltyOrderStatDto } from './dto/loyalty-order-stat.dto';
import { AuthGuard } from '../../guards/auth.guard';
import { AccountCtx } from '../../decorators/context.decorator';

@Resolver(() => LoyaltyReportStatDto)
@UseGuards(AuthGuard)
export class LoyaltyResolver {
	constructor(private readonly loyaltyService: LoyaltyService) {}

	@Query(() => [LoyaltyReportStatDto])
	async loyaltyReportStat(
		@AccountCtx() _account: AccountEntity,
	): Promise<LoyaltyReportStatDto[]> {
		return await this.loyaltyService.getReportStat();
	}

	@Query(() => [LoyaltyOrderStatDto])
	async loyaltyReportOrderStat(
		@AccountCtx() _account: AccountEntity,
		@Args('period', { type: () => [String], nullable: true }) period?: [string, string],
	): Promise<LoyaltyOrderStatDto[]> {
		if (!period || !Array.isArray(period) || period.length !== 2 || !period[0] || !period[1]) {
			throw new Error('Период должен быть массивом из двух дат!');
		}
		const periodFilter = {
			period: [new Date(period[0]), new Date(period[1])] as [Date, Date],
		};
		return await this.loyaltyService.loyaltyReportOrderStat(periodFilter);
	}
}
