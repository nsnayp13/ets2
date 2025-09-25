import { Resolver, Query, Args } from '@nestjs/graphql';
import { RealizationService } from '@ets/service';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';
import { RealizationSummaryFilterDto } from './dto/realization-summary-filter.dto';
import { SaleSummary } from '../realization/model/realization-filter.output';
import { GroupBy } from '../../enums/group-by.enum';

@Resolver()
@UseGuards(AuthGuard)
export class RealizationResolver {
	constructor(private readonly realService: RealizationService) {}

	@Query(() => [SaleSummary])
	async summary(
		@Args('groupBy', { type: () => [GroupBy], nullable: true }) groupBy?: GroupBy[],
		@Args('period', { type: () => [String], nullable: true }) period?: [string, string],
		@Args('productIds', { type: () => [Number], nullable: true }) productIds?: number[],
		@Args('brandIds', { type: () => [Number], nullable: true }) brandIds?: number[],
		@Args('groupIds', { type: () => [Number], nullable: true }) groupIds?: number[],
		@Args('departmentIds', { type: () => [Number], nullable: true }) departmentIds?: number[],
		@Args('authorIds', { type: () => [Number], nullable: true }) authorIds?: number[],
		@Args('clientIds', { type: () => [Number], nullable: true }) clientIds?: number[],
		@Args('onlyWorkDays', { type: () => Boolean, nullable: true }) onlyWorkDays?: boolean,
		@Args('excludeContractorIds', { type: () => [Number], nullable: true })
		excludeContractorIds?: number[],
		@Args('excludeCompanyIds', { type: () => [Number], nullable: true })
		excludeCompanyIds?: number[],
	) {
		const dto: RealizationSummaryFilterDto = {
			groupBy,
			period: period ? [new Date(period[0]), new Date(period[1])] : undefined,
			productIds,
			brandIds,
			groupIds,
			departmentIds,
			authorIds,
			clientIds,
			onlyWorkDays,
			excludeContractorIds,
			excludeCompanyIds,
		};

		return this.realService.summary(dto);
	}
}
