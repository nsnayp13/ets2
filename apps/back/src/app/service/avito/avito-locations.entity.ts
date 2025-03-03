import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ tableName: 'avito_locations' })
export class AvitoLocationsEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: number;

	@Property()
	name: string;
}
