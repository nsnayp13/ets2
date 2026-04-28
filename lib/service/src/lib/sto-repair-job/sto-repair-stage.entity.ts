import { Entity, ManyToOne, PrimaryKey, Property, Unique } from '@mikro-orm/core';
import { StoPostEntity } from '../sto-post/sto-post.entity';
import { StoRepairJobEntity } from './sto-repair-job.entity';
import { StoRepairStageKind, StoRepairStageStatus } from './sto-repair-job.types';

@Entity({ schema: 'public', tableName: 'sto_repair_stage' })
@Unique({ properties: ['job', 'kind'] })
export class StoRepairStageEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: number;

	@ManyToOne({ entity: () => StoRepairJobEntity, nullable: false, fieldName: 'job_id' })
	job!: StoRepairJobEntity;

	@Property({ length: 20, nullable: false })
	kind!: StoRepairStageKind;

	@Property({ length: 20, nullable: false })
	status!: StoRepairStageStatus;

	@ManyToOne({ entity: () => StoPostEntity, nullable: false, fieldName: 'post_id' })
	post!: StoPostEntity;

	@Property({ columnType: 'int4', nullable: false, fieldName: 'start_slot' })
	startSlot!: number;

	@Property({ columnType: 'int4', nullable: false })
	duration!: number;
}
