import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { ProductEntity } from './product.entity';

@Entity({ schema: 'prdt', tableName: 'product_param' })
export class ProductParamEntity {
	@PrimaryKey({ columnType: 'bigint' })
	id!: number;

	@ManyToOne({
		entity: () => ProductEntity,
		fieldName: 'product_id',
		nullable: false,
	})
	product!: ProductEntity;

	@Property({ length: 255, nullable: false })
	name: string;

	@Property({ columnType: 'text', nullable: false })
	value!: string;

	@Property({ fieldName: 'product_param_type_id', nullable: true })
	typeId?: number;

	@Property({ fieldName: 'information_source_id', type: 'smallint', nullable: true })
	informationSourceId?: number;

	@Property({ fieldName: 'date_change', columnType: 'timestamp', defaultRaw: 'now()' })
	dateChange!: Date;

	@Property({ fieldName: 'dm', columnType: 'timestamp(0)', nullable: true })
	dm?: Date;
}
