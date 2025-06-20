import { Entity, ManyToOne, OptionalProps, PrimaryKey, Property, Unique } from '@mikro-orm/core';
import { Product } from './Product';
import { Warehouse } from './Warehouse';

@Entity({ schema: 'prdt' })
@Unique({ name: 'icc_period_idx', properties: ['period', 'warehouse', 'product'] })
export class IccPeriod {
	[OptionalProps]?: 'dateUpdate' | 'period';

	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => Product })
	product!: Product;

	@Property({ columnType: 'bpchar', length: 8 })
	warehouseCode!: unknown;

	@Property({ columnType: 'bpchar', length: 1 })
	iccP!: unknown;

	@Property({ columnType: 'bpchar', length: 1 })
	iccC!: unknown;

	@Property({ columnType: 'bpchar', length: 1 })
	icc!: unknown;

	@Property({ length: 6, defaultRaw: 'now()' })
	dateUpdate!: Date;

	@Property({ columnType: 'date', defaultRaw: '(now())::date' })
	period!: string;

	@ManyToOne({ entity: () => Warehouse })
	warehouse!: Warehouse;
}
