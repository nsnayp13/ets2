import { Field, Int, ObjectType } from '@nestjs/graphql';
import { StoRepairStageOutput } from './sto-repair-stage.output';

@ObjectType()
export class StoRepairJobOutput {
	@Field(() => String)
	id: string;

	@Field(() => String)
	name: string;

	@Field(() => String)
	car: string;

	@Field(() => Int, { nullable: true })
	createdByUserId?: number | null;

	@Field(() => Date, { nullable: true })
	plannedPickupAt?: Date | null;

	@Field(() => String, { nullable: true })
	nameplate?: string | null;

	@Field(() => Date, { nullable: true })
	warehouseReceivedAt?: Date | null;

	@Field(() => String, { nullable: true })
	warehouseDriverName?: string | null;

	@Field(() => Date, { nullable: true })
	repairDispatchedAt?: Date | null;

	@Field(() => String, { nullable: true })
	repairDriverName?: string | null;

	@Field(() => Date, { nullable: true })
	returnedToWarehouseAt?: Date | null;

	@Field(() => String, { nullable: true })
	returnDriverName?: string | null;

	@Field(() => String)
	colorId: string;

	@Field(() => String)
	repairKanbanColumnId: string;

	@Field(() => Date, { nullable: true })
	arrivalToStoAt: Date | null;

	@Field(() => Boolean)
	diagnosticDone: boolean;

	@Field(() => Boolean)
	needsReplan: boolean;

	@Field(() => Date, { nullable: true })
	repairApprovalExpiresAt: Date | null;

	@Field(() => Date, { nullable: true })
	repairConfirmedAt?: Date | null;

	@Field(() => Date, { nullable: true })
	repairReservedAt?: Date | null;

	@Field(() => Date)
	dateCreate: Date;

	@Field(() => Date)
	dateModified: Date;

	@Field(() => StoRepairStageOutput, { nullable: true })
	stageDiagnostic: StoRepairStageOutput | null;

	@Field(() => StoRepairStageOutput, { nullable: true })
	stageRepair: StoRepairStageOutput | null;
}
