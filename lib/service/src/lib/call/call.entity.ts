import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';

import { ClientEntity } from '../entity/client.entity';
import { UserEntity } from '../user/user.entity';
import { CallRepository } from './call.repository';

@Entity({ schema: 'cstmr', tableName: 'calls', repository: () => CallRepository })
export class CallEntity {
	@Property({ nullable: true })
	bitrixUserId?: number;

	@Property({ columnType: 'text', nullable: true })
	bitrixId?: string;

	@Property({ columnType: 'text', nullable: true, fieldName: 'deal_id' })
	dealId?: string;

	@Property({ columnType: 'jsonb', nullable: true })
	mango?: Record<string, unknown>;

	@Property({ columnType: 'int8', nullable: true })
	phoneNumber?: string;

	@Property({ columnType: 'int8', nullable: true, fieldName: 'phone_number_ets' })
	phoneEts?: string;

	@Property({ type: Date, length: 6, nullable: true, fieldName: 'dc' })
	dc?: Date;

	@Property({ type: 'timestamptz', nullable: true, fieldName: 'date_create' })
	dateCreate?: Date;

	@Property({ nullable: true })
	incoming?: boolean;

	@Property({ nullable: true })
	temp?: boolean;

	@Property({ nullable: true })
	duration?: number;

	@Property({ nullable: true })
	status?: number;

	@Property({ nullable: true })
	statusCode?: number;

	@Property({ nullable: true })
	providerId?: number;

	@Property({ columnType: 'text', nullable: true })
	linkRecord?: string;

	@Property({ nullable: true })
	idOld?: number;

	@Property({ nullable: true })
	ext?: number;

	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@Property({ nullable: true, default: true })
	recordFetched?: boolean = true;

	@ManyToOne({ entity: () => UserEntity, nullable: true, fieldName: 'user_id' })
	user: UserEntity | null;

	@Property({ nullable: true })
	beelineRecordId?: number;

	@Property({ columnType: 'text', nullable: true })
	params?: string;

	@Property({ columnType: 'text', nullable: true })
	transcribe?: string;

	@Property({ columnType: 'text', nullable: true })
	winterraTaskId?: string;

	@Property({ columnType: 'jsonb', nullable: true })
	winterra?: Record<string, unknown>;

	@Property({ columnType: 'jsonb', nullable: true })
	bitrix?: { callId?: string; contactId?: string; dealId?: string };

	@ManyToOne({ entity: () => ClientEntity, nullable: true, fieldName: 'company_department_id' })
	client: ClientEntity | null;

	@Property({ type: String, columnType: 'text', nullable: true })
	utm?: string;
}
