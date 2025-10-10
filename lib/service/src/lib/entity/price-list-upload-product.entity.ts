import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { ProductEntity } from '../product/product.entity';
import { PriceListUploadEntity } from './price-list-upload.entity';

@Entity({
	schema: 'public',
	tableName: 'price_list_upload_product',
})
export class PriceListUploadProductEntity {
	@PrimaryKey()
	id!: number;

	@Property({ columnType: 'int8', nullable: false })
	qty: number;

	@Property({ columnType: 'numeric', nullable: false })
	price: number;

	@Property({ columnType: 'numeric', nullable: true })
	priceWithMarkup?: number;

	@Property({ columnType: 'text', nullable: false })
	name: string;

	@ManyToOne({
		entity: () => PriceListUploadEntity,
		fieldName: 'price_list_upload_id',
		nullable: false,
	})
	priceListUpload: PriceListUploadEntity;

	@ManyToOne({
		entity: () => ProductEntity,
		fieldName: 'product_id',
		nullable: true,
		columnType: 'bigint',
	})
	product: ProductEntity;

	@Property({ length: 6, defaultRaw: 'now()', fieldName: 'dc' })
	dateCreate: Date;
}
