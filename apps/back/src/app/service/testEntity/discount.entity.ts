import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ tableName: '_d_discount_type', schema: 'ordr' })
export class DiscountEntity {
	@PrimaryKey()
	id!: number;

	@Property({ length: 80, nullable: true })
	name?: string;

	@Property({ columnType: 'float8', nullable: true })
	coef?: number;

	@Property({ nullable: true })
	s?: number;
}
