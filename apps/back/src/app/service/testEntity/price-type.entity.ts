import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'prdt', tableName: 'price_type' })
export class PriceTypeEntity {
	@PrimaryKey()
	id!: number;

	@Property({ length: 255, nullable: true })
	name: string | null;
}
