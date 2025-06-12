import {
	Collection,
	Entity,
	ManyToOne,
	OneToMany,
	PrimaryKey,
	Property,
	Unique,
} from '@mikro-orm/core';
import { PartnerEntity } from '../department/partner.entity';
import { MovementProductEntity } from './movement-product.entity';

@Entity({ schema: 'alfa', tableName: 'movement' })
export class MovementEntity {
	@PrimaryKey({ columnType: 'bigint', type: 'int' })
	id!: number;

	@Unique()
	@Property({ length: 36, nullable: false, fieldName: 'ref_key' })
	refKey!: string;

	@ManyToOne({ entity: () => PartnerEntity, nullable: false })
	departmentFrom!: PartnerEntity;

	@ManyToOne({ entity: () => PartnerEntity, nullable: false })
	departmentTo!: PartnerEntity;

	@Property({ length: 6, defaultRaw: 'now()', fieldName: 'dc' })
	dateCreate!: Date;

	@Property({ default: false })
	closed = false;

	@OneToMany(() => MovementProductEntity, movementProduct => movementProduct.movement)
	products = new Collection<MovementProductEntity>(this);
}
