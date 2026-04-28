import { Collection, Entity, ManyToOne, OneToMany, PrimaryKey, Property } from '@mikro-orm/core';
import { StoRepairJobRepository } from './sto-repair-job.repository';
import { StoRepairStageEntity } from './sto-repair-stage.entity';
import { StoRepairKanbanColumnId } from './sto-repair-job.types';
import { UserEntity } from '../user/user.entity';

@Entity({
	schema: 'public',
	tableName: 'sto_repair_job',
	repository: () => StoRepairJobRepository,
})
export class StoRepairJobEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: number;

	@Property({ length: 50, nullable: false, unique: true })
	code!: string;

	@Property({ length: 150, nullable: false })
	name!: string;

	@Property({ length: 150, nullable: false, default: '' })
	car = '';

	@ManyToOne({ entity: () => UserEntity, nullable: true, fieldName: 'created_by_user_id' })
	createdBy?: UserEntity | null;

	@Property({
		type: 'timestamptz',
		nullable: true,
		columnType: 'timestamptz(6)',
		fieldName: 'planned_pickup_at',
	})
	plannedPickupAt?: Date | null;

	@Property({ length: 100, nullable: true, fieldName: 'nameplate' })
	nameplate?: string | null;

	@Property({
		type: 'timestamptz',
		nullable: true,
		columnType: 'timestamptz(6)',
		fieldName: 'warehouse_received_at',
	})
	warehouseReceivedAt?: Date | null;

	@Property({ length: 100, nullable: true, fieldName: 'warehouse_driver_name' })
	warehouseDriverName?: string | null;

	@Property({
		type: 'timestamptz',
		nullable: true,
		columnType: 'timestamptz(6)',
		fieldName: 'repair_dispatched_at',
	})
	repairDispatchedAt?: Date | null;

	@Property({ length: 100, nullable: true, fieldName: 'repair_driver_name' })
	repairDriverName?: string | null;

	@Property({
		type: 'timestamptz',
		nullable: true,
		columnType: 'timestamptz(6)',
		fieldName: 'returned_to_warehouse_at',
	})
	returnedToWarehouseAt?: Date | null;

	@Property({ length: 100, nullable: true, fieldName: 'return_driver_name' })
	returnDriverName?: string | null;

	@Property({ length: 30, nullable: false, fieldName: 'color_id' })
	colorId!: string;

	@Property({ length: 50, nullable: false, fieldName: 'repair_kanban_column_id' })
	repairKanbanColumnId!: StoRepairKanbanColumnId;

	@Property({
		type: 'timestamptz',
		nullable: true,
		columnType: 'timestamptz(6)',
		fieldName: 'arrival_to_sto_at',
	})
	arrivalToStoAt?: Date | null;

	@Property({ columnType: 'boolean', nullable: false, default: false, fieldName: 'diagnostic_done' })
	diagnosticDone = false;

	@Property({ columnType: 'boolean', nullable: false, default: false, fieldName: 'needs_replan' })
	needsReplan = false;

	@Property({
		type: 'timestamptz',
		nullable: true,
		columnType: 'timestamptz(6)',
		fieldName: 'repair_approval_expires_at',
	})
	repairApprovalExpiresAt?: Date | null;

	@Property({
		type: 'timestamptz',
		nullable: true,
		columnType: 'timestamptz(6)',
		fieldName: 'repair_confirmed_at',
	})
	repairConfirmedAt?: Date | null;

	@Property({
		type: 'timestamptz',
		nullable: true,
		columnType: 'timestamptz(6)',
		fieldName: 'repair_reserved_at',
	})
	repairReservedAt?: Date | null;

	@Property({
		type: 'timestamptz',
		nullable: false,
		columnType: 'timestamptz(6)',
		defaultRaw: 'now()',
		fieldName: 'date_create',
	})
	dateCreate!: Date;

	@Property({
		type: 'timestamptz',
		nullable: false,
		columnType: 'timestamptz(6)',
		defaultRaw: 'now()',
		fieldName: 'date_modified',
		onUpdate: () => new Date(),
	})
	dateModified!: Date;

	@OneToMany(() => StoRepairStageEntity, stage => stage.job, { orphanRemoval: true })
	stages = new Collection<StoRepairStageEntity>(this);
}
