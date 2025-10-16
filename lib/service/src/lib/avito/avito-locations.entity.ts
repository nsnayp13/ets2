import { Entity, PrimaryKey, Property } from '@mikro-orm/core';
import { AvitoLocationsRepository } from './avito-locations.repository';

@Entity({ tableName: 'avito_locations', repository: () => AvitoLocationsRepository })
export class AvitoLocationsEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: number;

	@Property()
	name: string;
}
