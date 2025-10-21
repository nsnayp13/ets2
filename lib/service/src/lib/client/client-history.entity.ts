import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { ClientEntity } from '../entity/client.entity';
import { UserEntity } from '../user/user.entity';
import { ClientHistoryRepository } from './client-history.repository';

@Entity({
	schema: 'cstmr',
	tableName: 'company_department_history',
	repository: () => ClientHistoryRepository,
})
export class ClientHistoryEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: number;

	@Property({ columnType: 'timestamp', default: 'now()' })
	dateCreate!: Date;

	@Property({ columnType: 'text', nullable: true })
	comment?: string | null;

	@ManyToOne({ entity: () => UserEntity, nullable: true, fieldName: 'user_id' })
	user?: UserEntity | null;

	@ManyToOne({ entity: () => UserEntity, nullable: true, fieldName: 'responsible_id' })
	responsible?: UserEntity | null;

	@ManyToOne({ entity: () => ClientEntity, nullable: true, fieldName: 'company_department_id' })
	client?: ClientEntity | null;
}
