import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'cstmr', tableName: 'company_type_service' })
export class TypeServiceEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: number;

	@Property({ length: 255, nullable: true })
	name?: string;

	@Property({ columnType: 'text', nullable: true })
	description?: string;
}
