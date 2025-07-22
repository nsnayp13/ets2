import { Entity, PrimaryKey, Property, ManyToOne } from '@mikro-orm/core';
import { ProductEntity } from '../product/product.entity';
import { PriceListEntity } from '../testEntity/price-list.entity';
import { OffersOutgoingRepository } from './offers-outgoing.repository';

@Entity({
	tableName: 'offers_outgoing',
	schema: 'public',
	repository: () => OffersOutgoingRepository,
})
export class OffersOutgoingEntity {
	@PrimaryKey({ columnType: 'bigint', type: 'int' })
	id!: number;

	@ManyToOne({
		entity: () => PriceListEntity,
		fieldName: 'price_list_id',
		nullable: false,
	})
	priceList!: PriceListEntity;

	@ManyToOne({
		entity: () => ProductEntity,
		fieldName: 'product_id',
		nullable: false,
	})
	product!: ProductEntity;

	@Property({ columnType: 'numeric(15,2)', nullable: false })
	price!: number;

	@Property({ columnType: 'integer', nullable: false })
	qty!: number;

	@Property({ columnType: 'timestamp', nullable: false, defaultRaw: 'now()', fieldName: 'dm' })
	dateModified!: Date;
}
