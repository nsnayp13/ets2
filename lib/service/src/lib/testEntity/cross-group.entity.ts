import { Collection, Entity, OneToMany, PrimaryKey, Property } from '@mikro-orm/core';
import { ProductEntity } from '../product/product.entity';
import { CrossGroupRepository } from './cross-group.repository';

@Entity({ schema: 'prdt', tableName: 'cross_group', repository: () => CrossGroupRepository })
export class CrossGroupEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: number;

	// @Unique({name: 'cross_group_idx_old'})
	// @Property({columnType: 'int8', nullable: true})
	// crossGroupOld?: string;

	@Property({ length: 6, nullable: true, fieldName: 'dc' })
	dateCreate?: Date;

	// @Property({length: 255, nullable: true})
	// name?: string;
	//
	// @Property({columnType: 'int8', nullable: true})
	// alternGroup?: string;
	//
	// @Property({columnType: 'text', nullable: true})
	// tech?: string;
	//
	// @Property({default: true})
	// unionEnable: boolean = true;
	//
	// @Property({length: 6, defaultRaw: 'now()'})
	// dateChange!: Date;
	//
	// @ManyToOne({
	//   entity: () => Product,
	//   nullable: true,
	//   index: 'cross_group_idx1',
	// })
	// genericProduct?: Product;
	//
	// @ManyToOne({
	//   entity: () => ProductGroup,
	//   nullable: true,
	//   index: 'cross_group_idx',
	// })
	// productGroup?: ProductGroup;

	@OneToMany(() => ProductEntity, product => product.crossGroup)
	products = new Collection<ProductEntity>(this);
}
