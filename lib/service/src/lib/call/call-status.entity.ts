import { Entity, PrimaryKey, Property } from '@mikro-orm/core';
import { CallStatusRepository } from './call-status.repository';

@Entity({ schema: 'cstmr', tableName: 'call_status', repository: () => CallStatusRepository })
export class CallStatusEntity {
	@Property({ length: 100, nullable: true })
	status!: string;

	@PrimaryKey()
	id!: number;
}
