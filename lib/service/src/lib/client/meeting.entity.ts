import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';

import { UserEntity } from '../user/user.entity';
import { ClientEntity } from '../entity/client.entity';
import { AddressEntity } from '../entity/address.entity';
import { MeetingRepository } from './meeting.repository';

@Entity({ schema: 'cstmr', tableName: 'meeting', repository: () => MeetingRepository })
export class MeetingEntity {
	@PrimaryKey()
	id!: number;

	@ManyToOne({ entity: () => ClientEntity, fieldName: 'company_department_id' })
	client!: ClientEntity;

	@ManyToOne({ entity: () => AddressEntity })
	address!: AddressEntity;

	@ManyToOne({ entity: () => UserEntity })
	user!: UserEntity;

	@Property({ columnType: 'text', nullable: true })
	text1: string | null;

	@Property({ columnType: 'text', nullable: true })
	text2: string | null;

	@Property({ columnType: 'text', nullable: true })
	text3: string | null;

	@Property({ columnType: 'date' })
	date: string;

	@Property({ columnType: 'text', nullable: true })
	description: string | null;

	@Property({ length: 6, nullable: false })
	dateCreate: Date;

	@Property({ nullable: true })
	potential: number | null;

	@Property({ nullable: true })
	wirksam: number | null;

	@Property({ nullable: true })
	aggregateId: number | null;

	@Property({ nullable: true })
	aggregate: number | null;

	@Property({ type: 'integer[]', nullable: true, default: null })
	fileIds: number[] | null;
}
