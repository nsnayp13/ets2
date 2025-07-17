import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { ProductEntity } from '../product/product.entity';
import { RefundRequestEntity } from './refund-request.entity';

@Entity({ schema: 'public', tableName: 'refund_request_products' })
export class RefundRequestProductsEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: number;

	@ManyToOne(() => RefundRequestEntity)
	refundRequest!: RefundRequestEntity;

	@ManyToOne(() => ProductEntity)
	product!: ProductEntity;

	@Property()
	qty!: number;

	@Property({ length: 255 })
	nameFromDocument!: string;

	@Property()
	priceFromDocument!: number;

	@Property({ nullable: true, length: 50 })
	gtd?: string;
}
