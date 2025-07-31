import { Entity, Enum, PrimaryKey, Property } from '@mikro-orm/core';
import { StatusEnum } from './enums/status.enum';

@Entity({ tableName: 'outbox_tasks' })
export class OutboxTaskEntity {
	@PrimaryKey()
	id!: number;

	@Property({ length: 150, nullable: false })
	name: string;

	@Enum({ type: 'string', items: () => StatusEnum, nullable: false, default: StatusEnum.NEW })
	status!: StatusEnum;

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
		this.status = StatusEnum.PROCESS;
		this.dateProcessed = new Date();
	}

	markAsDone() {
		this.status = StatusEnum.DONE;
		this.dateProcessed = new Date();
	}
}
