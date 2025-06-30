import { Resolver, Query, Args } from '@nestjs/graphql';
import { CreateRequestContext, EntityManager } from '@mikro-orm/core';
import { FieldsGql } from '../../utils/fields-gql.decorator';
import { GroupBy, SaleSummary } from './realization-filter.output';
import { RealizationService } from './realization.service';
import { RealizationSummaryFilterDto } from './realization-summary-filter.dto';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';

@Resolver()
@UseGuards(AuthGuard)
export class RealizationResolver {
	constructor(
		private readonly realService: RealizationService,
		private em: EntityManager,
	) {}

	@Query(() => [SaleSummary])
	@CreateRequestContext()
	async summary(
		@FieldsGql() fields: Record<string, any>,
		@Args('groupBy', { type: () => [GroupBy], nullable: true }) groupBy?: GroupBy[],
		@Args('period', { type: () => [String], nullable: true }) period?: [string, string],
		@Args('productIds', { type: () => [Number], nullable: true }) productIds?: number[],
		@Args('brandIds', { type: () => [Number], nullable: true }) brandIds?: number[],
		@Args('groupIds', { type: () => [Number], nullable: true }) groupIds?: number[],
		@Args('departmentIds', { type: () => [Number], nullable: true }) departmentIds?: number[],
		@Args('authorIds', { type: () => [Number], nullable: true }) authorIds?: number[],
		@Args('onlyWorkDays', { type: () => Boolean, nullable: true }) onlyWorkDays?: boolean,
	) {
		const dto: RealizationSummaryFilterDto = {
			groupBy,
			period: period ? [new Date(period[0]), new Date(period[1])] : undefined,
			productIds,
			brandIds,
			groupIds,
			departmentIds,
			authorIds,
			onlyWorkDays,
		};

		return this.realService.summary(dto);
	}
}
