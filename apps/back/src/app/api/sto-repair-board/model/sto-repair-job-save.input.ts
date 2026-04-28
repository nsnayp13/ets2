import { Field, InputType } from '@nestjs/graphql';
import { IsBoolean, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { SaveStoRepairJobType } from '@ets/service';
import { StoRepairStageInput } from './sto-repair-stage.input';

@InputType()
export class StoRepairJobSaveInput implements SaveStoRepairJobType {
	@Field(() => String)
	@IsString()
	@MaxLength(50)
	id: string;

	@Field(() => String)
	@IsString()
	@MaxLength(150)
	name: string;

	@Field(() => String)
	@IsString()
	@MaxLength(150)
	car: string;

	@Field(() => Date, { nullable: true })
	@IsOptional()
	plannedPickupAt?: Date | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	@MaxLength(100)
	nameplate?: string | null;

	@Field(() => Date, { nullable: true })
	@IsOptional()
	warehouseReceivedAt?: Date | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	@MaxLength(100)
	warehouseDriverName?: string | null;

	@Field(() => Date, { nullable: true })
	@IsOptional()
	repairDispatchedAt?: Date | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	@MaxLength(100)
	repairDriverName?: string | null;

	@Field(() => Date, { nullable: true })
	@IsOptional()
	returnedToWarehouseAt?: Date | null;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	@MaxLength(100)
	returnDriverName?: string | null;

	@Field(() => String)
	@IsString()
	@MaxLength(30)
	colorId: string;

	@Field(() => String)
	@IsString()
	@IsIn([
		'repair-request',
		'warehouse-in',
		'delivery-to-repair',
		'approval',
		'repair',
		'warehouse-return',
		'delivered-to-client',
		'reclamation',
		'repair-refusal',
	])
	repairKanbanColumnId:
		| 'repair-request'
		| 'warehouse-in'
		| 'delivery-to-repair'
		| 'approval'
		| 'repair'
		| 'warehouse-return'
		| 'delivered-to-client'
		| 'reclamation'
		| 'repair-refusal';

	@Field(() => Date, { nullable: true })
	@IsOptional()
	arrivalToStoAt: Date | null;

	@Field(() => Boolean)
	@IsBoolean()
	diagnosticDone: boolean;

	@Field(() => Boolean)
	@IsBoolean()
	needsReplan: boolean;

	@Field(() => Date, { nullable: true })
	@IsOptional()
	repairApprovalExpiresAt: Date | null;

	@Field(() => Date, { nullable: true })
	@IsOptional()
	repairConfirmedAt?: Date | null;

	@Field(() => Date, { nullable: true })
	@IsOptional()
	repairReservedAt?: Date | null;

	@Field(() => StoRepairStageInput, { nullable: true })
	@IsOptional()
	stageDiagnostic: StoRepairStageInput | null;

	@Field(() => StoRepairStageInput, { nullable: true })
	@IsOptional()
	stageRepair: StoRepairStageInput | null;
}
