import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { UserEntity } from '../../../user/user.entity';
import { LEAD_STATUS } from './lead-status.enum';
import { LeadRepository } from '../lead.repository';

@Entity({ tableName: 'lead', repository: () => LeadRepository })
export class LeadEntity {
	@PrimaryKey()
	id!: number;

	@Property({ length: 6, nullable: false, default: 'now()' })
	dateCreate: Date = new Date();

	@Property({ columnType: 'text', nullable: true })
	utm: string | null;

	@Property({ columnType: 'text', nullable: true })
	region: string | null;

	@Property({ columnType: 'bigint', nullable: false })
	phone: number;

	@ManyToOne({ entity: () => UserEntity })
	user!: UserEntity;

	@Property({ columnType: 'text', nullable: true })
	description: string | null;

	@Property({ columnType: 'text', nullable: true })
	status: LEAD_STATUS | null;
}
