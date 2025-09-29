import { Args, Query, Resolver } from '@nestjs/graphql';
import { Field, ObjectType, Int } from '@nestjs/graphql';
import {
	WarehouseOrderService,
	WarehouseOrderFilter,
	WarehouseOrderReportFlat,
} from '@ets/service';
import { AccountCtx } from '../../decorators/context.decorator';
import { AccountEntity } from '@ets/service';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';

@ObjectType()
export class WarehouseOrderReportFlatModel {
	@Field({ nullable: true })
	groupValue: string | null;

	@Field()
	warehouseName: string;

	@Field(() => Int)
	qty: number;

	@Field(() => Int)
	inputQty: number;

	@Field(() => Int)
	outputQty: number;

	@Field(() => Int)
	weight: number;

	@Field(() => Int)
	inputWeight: number;

	@Field(() => Int)
	outputWeight: number;

	@Field(() => Int)
	qtyWeight: number;

	@Field(() => Int)
	inputQtyWeight: number;

	@Field(() => Int)
	outputQtyWeight: number;

	@Field(() => Int)
	avgWeight: number;

	@Field(() => Int)
	docsQty: number;

	@Field(() => Int)
	docsInputQty: number;

	@Field(() => Int)
	docsOutputQty: number;
}

@Resolver(() => WarehouseOrderReportFlatModel)
@UseGuards(AuthGuard)
export class WarehouseOrderResolver {
	constructor(private readonly warehouseOrderService: WarehouseOrderService) {}

	@Query(() => [WarehouseOrderReportFlatModel])
	async getWarehouseOrderReport(
		@AccountCtx() account: AccountEntity,
		@Args('startDate') startDate: string,
		@Args('endDate') endDate: string,
		@Args('warehouseIds', { type: () => [String], nullable: true }) warehouseIds?: string[],
		@Args('onlyWorkDays', { type: () => Boolean, nullable: true }) onlyWorkDays?: boolean,
		@Args('groupBy', { type: () => String, nullable: true }) groupBy?: 'day' | 'month' | null,
	): Promise<WarehouseOrderReportFlat[]> {
		const warehouseFilter: WarehouseOrderFilter & { onlyWorkDays?: boolean } = {
			startDate,
			endDate,
			warehouseIds,
			onlyWorkDays,
			groupBy,
		};

		const report = await this.warehouseOrderService.getWarehouseOrderReport(warehouseFilter);
		return report;
	}
}
