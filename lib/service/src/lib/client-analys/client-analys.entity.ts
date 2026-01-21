import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { ClientEntity } from '../entity/client.entity';
import { ClientAnalysRepository } from './client-analys.repository';

export enum ClientAnalysStatus {
	PENDING = 'pending',
	PROCESSING = 'processing',
	COMPLETED = 'completed',
	FAILED = 'failed',
}

@Entity({ schema: 'public', tableName: 'client_analys', repository: () => ClientAnalysRepository })
export class ClientAnalysEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: number;

	@ManyToOne({ entity: () => ClientEntity, nullable: false, fieldName: 'client_id' })
	client!: ClientEntity;

	@Property({
		columnType: 'varchar',
		length: 50,
		nullable: false,
		default: ClientAnalysStatus.PENDING,
	})
	status: ClientAnalysStatus = ClientAnalysStatus.PENDING;

	@Property({ columnType: 'jsonb', nullable: true })
	result?: Record<string, unknown> | null;

	@Property({ nullable: true })
	scope?: number | null;

	@Property({
		type: 'timestamptz',
		nullable: false,
		defaultRaw: 'now()',
		fieldName: 'created_at',
	})
	createdAt: Date = new Date();

	@Property({ type: 'timestamptz', nullable: true, fieldName: 'updated_at' })
	updatedAt?: Date | null;
}
