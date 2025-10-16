import {
	Collection,
	Entity,
	ManyToOne,
	OneToMany,
	PrimaryKey,
	Property,
	Unique,
} from '@mikro-orm/core';
import { DepartmentEntity } from '../department/department.entity';
import { MovementProductEntity } from './movement-product.entity';

@Entity({ schema: 'alfa', tableName: 'movement' })
export class MovementEntity {
	@PrimaryKey({ columnType: 'bigint', type: 'int' })
	id!: number;

	@Unique()
	@Property({ length: 36, nullable: false, fieldName: 'ref_key' })
	refKey!: string;

	@ManyToOne({ entity: () => DepartmentEntity, nullable: false })
	departmentFrom!: DepartmentEntity;

	@ManyToOne({ entity: () => DepartmentEntity, nullable: false })
	departmentTo!: DepartmentEntity;

	@Property({ length: 6, defaultRaw: 'now()', fieldName: 'dc' })
	dateCreate!: Date;

	@Property({ default: false })
	closed = false;

	@OneToMany(() => MovementProductEntity, movementProduct => movementProduct.movement)
	products = new Collection<MovementProductEntity>(this);
}
