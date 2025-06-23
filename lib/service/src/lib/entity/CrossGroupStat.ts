import { Entity, ManyToOne, OptionalProps, PrimaryKey, Property, Unique } from '@mikro-orm/core';
import { CrossGroup } from './CrossGroup';
import { Warehouse } from './Warehouse';

@Entity({ schema: 'reports' })
@Unique({ name: 'cross_group_stat_idx', properties: ['crossGroup', 'warehouse', 'date'] })
export class CrossGroupStat {
	[OptionalProps]?: 'isFreeStockBalance';

	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => CrossGroup })
	crossGroup!: CrossGroup;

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
