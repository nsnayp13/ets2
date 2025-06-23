import { Entity, ManyToOne, OptionalProps, PrimaryKey, Property } from '@mikro-orm/core';
import { Brand } from './Brand';
import { Warehouse } from './Warehouse';

@Entity({ schema: 'prdt' })
export class BrandWarehouseParam {
	[OptionalProps]?: 'koefMaxStock' | 'warehouseCode';

	@PrimaryKey()
	id!: number;

	@ManyToOne({ entity: () => Brand })
	brand!: Brand;

	@Property({ columnType: 'numeric', defaultRaw: '1.5' })
	koefMaxStock!: string;

	@Property({ length: 8, default: 'ЦБ999999' })
	warehouseCode!: string;

	@ManyToOne({ entity: () => Warehouse })
	warehouse!: Warehouse;
}
