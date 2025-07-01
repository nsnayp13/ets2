import { Resolver, Query, Args } from '@nestjs/graphql';
import { CreateRequestContext, EntityManager } from '@mikro-orm/core';
import {
	RealizationService,
	GroupBy,
	SaleSummary,
	RealizationSummaryFilterDto,
} from '@ets/service';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../guards/auth.guard';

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
