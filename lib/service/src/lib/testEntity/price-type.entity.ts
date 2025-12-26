import { Entity, PrimaryKey, Property } from '@mikro-orm/core';
import { PriceTypeRepository } from './price-type.repository';

@Entity({ schema: 'prdt', tableName: 'price_type', repository: () => PriceTypeRepository })
export class PriceTypeEntity {
	@PrimaryKey()
	id!: number;

	@Property({ length: 255, nullable: true })
	name: string | null;

	@Property({ nullable: false, default: true })
	visible!: boolean;
}
