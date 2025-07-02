import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ tableName: '_d_price_status', schema: 'prdt' })
export class PriceStatusEntity {
	@PrimaryKey({ columnType: 'bpchar', length: 2 })
	code!: unknown;

	@Property({ length: 250, nullable: true })
	name?: string;

	// @Property({ nullable: true })
	// nextStatus?: string[];
}
