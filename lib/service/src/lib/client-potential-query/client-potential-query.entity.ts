import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { ClientEntity } from '../entity/client.entity';
import { UserEntity } from '../user/user.entity';
import { ClientPotentialQueryRepository } from './client-potential-query.repository';

@Entity({
	schema: 'cstmr',
	tableName: 'company_department_potential_query',
	repository: () => ClientPotentialQueryRepository,
})
export class ClientPotentialQueryEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: number;

	@ManyToOne({ entity: () => ClientEntity, nullable: false, fieldName: 'company_department_id' })
	companyDepartment!: ClientEntity;

	@Property({ columnType: 'int4', nullable: false })
	value!: number;

	@ManyToOne({ entity: () => UserEntity, nullable: false, fieldName: 'user_id' })
	user!: UserEntity;

	@Property({ length: 6, nullable: false, defaultRaw: 'now()', fieldName: 'date_create' })
	dateCreate!: Date;

	@Property({ columnType: 'boolean', nullable: true })
	accepted?: boolean | null;

	@ManyToOne({ entity: () => UserEntity, nullable: true, fieldName: 'accepted_user_id' })
	acceptedUser?: UserEntity;

	@Property({ length: 6, nullable: true, fieldName: 'accepted_date' })
	acceptedDate?: Date;
}
