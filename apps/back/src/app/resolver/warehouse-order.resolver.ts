import { Args, Query, Resolver } from '@nestjs/graphql';
import { Field, ObjectType, Int } from '@nestjs/graphql';
import { WarehouseOrderService, WarehouseOrderFilter } from '@ets/service';
import { AccountCtx } from '../decorators/context.decorator';
import { AccountEntity } from '@ets/service';
import { AuthGuard } from '../guards/auth.guard';
import { UseGuards } from '@nestjs/common';

@ObjectType()
export class WarehouseHourlyStatsModel {
	@Field(() => Int)
	hour: number;

	@Field(() => Int)
	qty: number;

	@Field(() => Int)
	inputQty: number;

	@Field(() => Int)
	outputQty: number;
}

@ObjectType()
export class WarehouseDailyStatsModel {
	@Field(() => Int)
	qty: number;

	@Field(() => Int)
	inputQty: number;

	@Field(() => Int)
	outputQty: number;

	@Field(() => [WarehouseHourlyStatsModel])
	byHour: WarehouseHourlyStatsModel[];
}

@ObjectType()
export class WarehouseOrderReportModel {
	@Field()
	day: string;

	@Field()
	warehouseName: string;

	@Field(() => WarehouseDailyStatsModel)
	stat: WarehouseDailyStatsModel;
}

@Resolver(() => WarehouseOrderReportModel)
@UseGuards(AuthGuard)
export class WarehouseOrderResolver {
	constructor(private readonly warehouseOrderService: WarehouseOrderService) {}

	@Query(() => [WarehouseOrderReportModel])
	async getWarehouseOrderReport(
		@AccountCtx() account: AccountEntity,
		@Args('startDate') startDate: string,
		@Args('endDate') endDate: string,
		@Args('warehouseIds', { type: () => [String], nullable: true }) warehouseIds?: string[],
		@Args('onlyWorkDays', { type: () => Boolean, nullable: true }) onlyWorkDays?: boolean,
	): Promise<WarehouseOrderReportModel[]> {
		const warehouseFilter: WarehouseOrderFilter & { onlyWorkDays?: boolean } = {
			startDate,
			endDate,
			warehouseIds,
			onlyWorkDays,
		};

		const report = await this.warehouseOrderService.getWarehouseOrderReport(warehouseFilter);
		return report.map(item => ({
			day: item.day,
			warehouseName: item.warehouseName,
			stat: {
				qty: item.stat.total.qty,
				inputQty: item.stat.total.inputQty,
				outputQty: item.stat.total.outputQty,
				byHour: item.stat.byHour.map(hour => ({
					hour: hour.hour,
					qty: hour.qty,
					inputQty: hour.inputQty,
					outputQty: hour.outputQty,
				})),
			},
		}));
	}

	@Query(() => String)
	async testWarehouseOrderApi(): Promise<string> {
		try {
			const result = await this.warehouseOrderService.testBasicQuery();
			return `Test successful. Found ${result?.length || 0} records.`;
		} catch (error) {
			return `Test failed: ${error.message}`;
		}
	}

	@Query(() => String)
	async generateWarehouseChart(
		@AccountCtx() account: AccountEntity,
		@Args('warehouseName') warehouseName: string,
		@Args('startDate') startDate: string,
		@Args('endDate') endDate: string,
		@Args('onlyWorkDays', { type: () => Boolean, nullable: true }) onlyWorkDays?: boolean,
	): Promise<string> {
		try {
			return await this.warehouseOrderService.generateWarehouseChart(
				warehouseName,
				startDate,
				endDate,
				onlyWorkDays,
			);
		} catch (error) {
			throw new Error(`Ошибка генерации графика: ${error.message}`);
		}
	}
}
