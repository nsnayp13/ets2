import { Entity, ManyToOne, OptionalProps, PrimaryKey, Property } from '@mikro-orm/core';
import { DCurrency } from './DCurrency';
import { OrderSupplierStatus } from './OrderSupplierStatus';
import { Supplier_Public } from './Supplier_public';
import { UserEntity } from './UserEntity';

@Entity()
export class OrderSupplier {
	[OptionalProps]?: 'currency' | 'orderDate' | 'status';

	@PrimaryKey()
	id!: number;

	@Property({ columnType: 'date', defaultRaw: 'now()' })
	orderDate!: string;

	@ManyToOne({ entity: () => Supplier_Public })
	supplier!: Supplier_Public;

	@ManyToOne({ entity: () => UserEntity, nullable: true })
	user?: UserEntity;

	@ManyToOne({ entity: () => DCurrency, fieldName: 'currency', default: 'RUB' })
	currency!: DCurrency;

	@Property({ columnType: 'numeric' })
	orderSum!: string;

	@ManyToOne({ entity: () => OrderSupplierStatus, defaultRaw: '1' })
	status!: OrderSupplierStatus;

	@Property()
	number!: number;

	@Property({ length: 255, nullable: true })
	numberOrder?: string;
}
