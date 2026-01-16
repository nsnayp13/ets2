import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { ProductEntity } from '../product/product.entity';
import { HitEntity } from '../hit/hit.entity';
import { OfferRequestEntity } from './offer-request.entity';
import { OfferRequestItemRepository } from './offer-request-item.repository';

@Entity({
	schema: 'public',
	tableName: 'offer_request_item',
	repository: () => OfferRequestItemRepository,
})
export class OfferRequestItemEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: number;

	@ManyToOne({
		entity: () => OfferRequestEntity,
		nullable: false,
		fieldName: 'offer_request_id',
	})
	offerRequest!: OfferRequestEntity;

	@ManyToOne({
		entity: () => ProductEntity,
		nullable: false,
		fieldName: 'product_id',
	})
	product!: ProductEntity;

	@ManyToOne({
		entity: () => HitEntity,
		nullable: false,
		fieldName: 'hit_id',
	})
	hit!: HitEntity;

	@Property({ nullable: false, default: 1 })
	quantity!: number;

	@Property({ nullable: false, default: 0 })
	order!: number;

	@Property({
		type: 'timestamptz',
		nullable: false,
		columnType: 'timestamptz(6)',
		defaultRaw: 'now()',
		fieldName: 'date_create',
	})
	dateCreate!: Date;
}
