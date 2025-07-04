import { Resolver, Query } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { LoyaltyService, LoyaltyReportStatDto, AccountEntity } from '@ets/service';
import { AuthGuard } from '../guards/auth.guard';
import { AccountCtx } from '../decorators/context.decorator';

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
}
