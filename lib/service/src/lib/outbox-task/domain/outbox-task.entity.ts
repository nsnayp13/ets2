import { Entity, Enum, PrimaryKey, Property } from '@mikro-orm/core';
import { OUTBOX_TASK_STATUS } from './enums/status.enum';
import { OutboxTaskRepository } from '../repository/outbox-task.repository';

@Entity({ tableName: 'outbox_tasks', repository: () => OutboxTaskRepository })
export class OutboxTaskEntity {
	@PrimaryKey()
	id!: number;

	@Property({ length: 150, nullable: false })
	name: string;

	@Enum({
		type: 'string',
		items: () => OUTBOX_TASK_STATUS,
		nullable: false,
		default: OUTBOX_TASK_STATUS.NEW,
	})
	status!: OUTBOX_TASK_STATUS;

	@Property({
		type: 'timestamptz',
		nullable: false,
		columnType: 'timestamptz(6)',
	})
	dateCreate!: Date;

	@Property({
		type: 'timestamptz',
		nullable: true,
		columnType: 'timestamptz(6)',
	})
	dateProcessed?: Date;

	@Property({
		type: 'timestamptz',
		nullable: true,
		columnType: 'timestamptz(6)',
	})
	dateDone?: Date;

	@Property({
		type: 'jsonb',
		nullable: true,
		default: null,
	})
	identityJson?: object | null;

	markAsProcessed() {
		this.status = OUTBOX_TASK_STATUS.PROCESS;
		this.dateProcessed = new Date();
	}

	markAsDone() {
		this.status = OUTBOX_TASK_STATUS.DONE;
		this.dateProcessed = new Date();
	}
}
