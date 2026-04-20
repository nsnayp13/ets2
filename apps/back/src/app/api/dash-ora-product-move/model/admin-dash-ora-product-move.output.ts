import { Field, GraphQLISODateTime, Int, ObjectType } from '@nestjs/graphql';
import { GraphQLJSON } from 'graphql-type-json';
import { BigIntScalar } from '../../../scalars/bigint.scalar';
import { AdminDashOraProductMoveStatusOutput } from './admin-dash-ora-product-move-status.output';
import type { DashOraProductMoveInfo } from '@ets/service';

@ObjectType('AdminDashOraProductMoveOutput')
export class AdminDashOraProductMoveOutput {
	@Field(() => BigIntScalar)
	documentId!: number;

	@Field(() => AdminDashOraProductMoveStatusOutput)
	status!: AdminDashOraProductMoveStatusOutput;

	@Field(() => GraphQLJSON, { nullable: true })
	info?: DashOraProductMoveInfo | null;

	@Field(() => GraphQLJSON, { nullable: true })
	bitrix?: {
		dealId: string;
		dm?: string;
	} | null;

	@Field(() => GraphQLISODateTime)
	dm!: Date;

	@Field(() => GraphQLISODateTime)
	deadline!: Date;

	@Field(() => Int)
	daysOverdue!: number;

	@Field(() => String, { nullable: true })
	description?: string | null;

	@Field(() => GraphQLISODateTime, { nullable: true })
	datePlanDealEnd?: Date | null;

	@Field(() => GraphQLISODateTime, { nullable: true })
	dateFactDealEnd?: Date | null;

	@Field(() => Int, { nullable: true })
	deviantDaysRequest?: number | null;

	@Field(() => Int, { nullable: true })
	deviantDaysPickingSource?: number | null;

	@Field(() => Int, { nullable: true })
	deviantDaysTransit?: number | null;

	@Field(() => Int, { nullable: true })
	deviantDaysAcceptanceTarget?: number | null;

	@Field(() => Int, { nullable: true })
	deviantDaysSendingToTk?: number | null;

	@Field(() => Int, { nullable: true })
	deviantDaysReceivedAtWarehouse?: number | null;

	@Field(() => Int, { nullable: true })
	deviantDays?: number | null;
}
