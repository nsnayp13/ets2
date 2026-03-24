import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { Product1cEntity } from './product-1c.entity';

@Entity({ schema: 'public', tableName: 'product_barcode' })
export class ProductBarcodeEntity {
	@PrimaryKey({ columnType: 'bigint' })
	id!: number;

	@ManyToOne({
		entity: () => Product1cEntity,
		fieldName: 'product_onec_id',
		nullable: false,
	})
	product1c!: Product1cEntity;

	@Property({ length: 200, nullable: false })
	barcode!: string;
}
