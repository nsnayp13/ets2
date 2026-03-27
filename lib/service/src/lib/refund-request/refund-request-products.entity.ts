import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { ProductEntity } from '../product/product.entity';
import { RefundRequestEntity } from './refund-request.entity';
import { RefundRequestId } from './refund-request-id.type';

@Entity({ schema: 'public', tableName: 'refund_request_products' })
export class RefundRequestProductsEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: number;

	@ManyToOne({ entity: () => RefundRequestEntity, fieldName: 'refund_request_id' })
	refundRequest!: RefundRequestEntity;

	@Property({ columnType: 'bigint', fieldName: 'refund_request_id', persist: false })
	refundRequestId!: RefundRequestId;

	@ManyToOne({ entity: () => ProductEntity, fieldName: 'product_id' })
	product!: ProductEntity;

	@Property()
	qty!: number;

	@Property({ length: 255, fieldName: 'name_from_document' })
	nameFromDocument!: string;

	@Property({ fieldName: 'price_from_document' })
	priceFromDocument!: number;

	@Property({ nullable: true, length: 50 })
	gtd?: string;
}
