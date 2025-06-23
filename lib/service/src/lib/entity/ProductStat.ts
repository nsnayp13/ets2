import { Entity, ManyToOne, OptionalProps, PrimaryKey, Property, Unique } from '@mikro-orm/core';
import { Product } from './Product';
import { Warehouse } from './Warehouse';

@Entity({ schema: 'reports' })
@Unique({ name: 'product_stat_idx', properties: ['product', 'warehouse', 'date'] })
export class ProductStat {
	[OptionalProps]?: 'isFreeStockBalance';

	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => Product })
	product!: Product;

	@ManyToOne({ entity: () => Warehouse })
	warehouse!: Warehouse;

	@Property({ columnType: 'date' })
	date!: string;

	@Property({ nullable: true })
	hitCount?: number;

	@Property({ columnType: 'numeric', nullable: true })
	hitSum?: string;

	@Property({ nullable: true })
	hitClient?: number;

	@Property({ columnType: 'numeric', nullable: true })
	saleCost?: string;

	@Property({ columnType: 'numeric', nullable: true })
	saleSum?: string;

	@Property({ nullable: true })
	saleClient?: number;

	@Property({ nullable: true })
	stockBalance?: number;

	@Property({ default: false })
	isFreeStockBalance: boolean = false;
}
