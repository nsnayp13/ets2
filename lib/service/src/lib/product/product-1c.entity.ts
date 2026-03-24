import { Collection, Entity, OneToMany, OneToOne, PrimaryKey, Property } from '@mikro-orm/core';

import { ProductEntity } from './product.entity';
import { Product1cRepository } from './product-1c.repository';
import { ProductBarcodeEntity } from './product-barcode.entity';

@Entity({ schema: 'public', tableName: 'product_1c', repository: () => Product1cRepository })
export class Product1cEntity {
	@PrimaryKey({ columnType: 'bigint', type: 'int' })
	id!: number;

	@Property({ columnType: 'uuid', nullable: false, fieldName: 'idref_1c' })
	idref1c!: string;

	@Property({ length: 8, nullable: false, fieldName: 'code_1c' })
	code1c!: string;

	@OneToOne(() => ProductEntity, { nullable: false, fieldName: 'product_id' })
	product!: ProductEntity;

	@Property({ nullable: true, fieldName: 'brand_1c' })
	brand1c?: string;

	@Property({ nullable: true, fieldName: 'name_1c' })
	name1c?: string;

	@Property({ nullable: false, default: false, fieldName: 'mark_del' })
	markDel = false;

	@Property({ columnType: 'bigint', nullable: false })
	version!: number;

	@Property({ nullable: true, fieldName: 'full_name_1c' })
	fullName1c?: string;

	@OneToMany(() => ProductBarcodeEntity, barcode => barcode.product1c)
	barcodes = new Collection<ProductBarcodeEntity>(this);

	// @Property({ columnType: 'bytea', nullable: false, fieldName: 'idref_1c_binary' })
	// idref1cBinary!: Buffer;
}
