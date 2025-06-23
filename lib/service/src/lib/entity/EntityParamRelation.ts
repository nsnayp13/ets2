import { Entity as E, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { Entity } from './Entity';
import { EntityParam } from './EntityParam';

@E()
export class EntityParamRelation {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => Entity })
	entity!: Entity;

	@Property({ columnType: 'text' })
	entityRowIdString!: string;

	@Property({ nullable: true })
	entityRowIdBytea?: Buffer;

	@Property({ columnType: 'uuid', nullable: true })
	entityRowIdUuid?: string;

	@Property({ columnType: 'int2', nullable: true })
	entityRowIdSmallint?: number;

	@Property({ columnType: 'int8', nullable: true })
	entityRowIdBigint?: string;

	@Property({ nullable: true })
	entityRowIdInteger?: number;

	@ManyToOne({ entity: () => EntityParam })
	entityParam!: EntityParam;

	@Property({ columnType: 'text', nullable: true })
	valueString?: string;

	@Property({ nullable: true })
	valueBoolean?: boolean;

	@Property({ length: 6, nullable: true })
	valueDatetime?: Date;

	@Property({ columnType: 'numeric', nullable: true })
	valueNumeric?: string;

	@Property({ nullable: true })
	valueInteger?: number;

	@Property({ columnType: 'int8', nullable: true })
	valueBigint?: string;

	@Property({ nullable: true })
	valueBytea?: Buffer;

	@Property({ columnType: 'uuid', nullable: true })
	valueUuid?: string;
}
