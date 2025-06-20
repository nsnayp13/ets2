import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'cstmr' })
export class Address {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@Property({ length: 6, nullable: true, defaultRaw: 'now()' })
	dc?: Date;

	@Property({ length: 6, nullable: true, defaultRaw: 'now()' })
	wtf?: Date;

	@Property({ nullable: true })
	region?: string;

	@Property({ length: 150, nullable: true })
	city?: string;

	@Property({ length: 150, nullable: true })
	street?: string;

	@Property({ length: 50, nullable: true })
	house?: string;

	@Property({ length: 50, nullable: true })
	korpus?: string;

	@Property({ length: 50, nullable: true })
	flat?: string;

	@Property({ columnType: 'float8', nullable: true })
	latitude?: string;

	@Property({ columnType: 'float8', nullable: true })
	longitude?: string;

	@Property({ columnType: 'float8', nullable: true })
	latitudeUp?: string;

	@Property({ columnType: 'float8', nullable: true })
	longitudeUp?: string;

	@Property({ columnType: 'float8', nullable: true })
	latitudeLow?: string;

	@Property({ columnType: 'float8', nullable: true })
	longitudeLow?: string;
}
