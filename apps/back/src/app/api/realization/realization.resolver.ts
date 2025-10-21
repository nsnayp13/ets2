import { Resolver, Query, Args } from '@nestjs/graphql';
import { RealizationService } from '@ets/service';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';
import { RealizationSummaryFilterInput } from './model/realization-summary-filter.input';
import { SaleSummary } from './model/realization-filter.output';

@Resolver()
@UseGuards(AuthGuard)
export class RealizationResolver {
	constructor(private readonly realService: RealizationService) {}

	@Query(() => [SaleSummary])
	async summary(@Args('filter') filter: RealizationSummaryFilterInput): Promise<SaleSummary[]> {
		return this.realService.summary(filter);
	}
}
