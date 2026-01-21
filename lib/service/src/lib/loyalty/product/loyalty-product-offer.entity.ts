import { Entity, ManyToOne, PrimaryKey, Property, Unique } from '@mikro-orm/core';
import { DepartmentEntity } from '../../department/department.entity';
import { ProductEntity } from '../../product/product.entity';
import { LoyaltyProductOfferRepository } from './loyalty-product-offer.repository';

@Entity({
	schema: 'public',
	tableName: 'loyalty_product_offer',
	repository: () => LoyaltyProductOfferRepository,
})
@Unique({ name: 'loyalty_product_offer_idx', properties: ['department', 'product'] })
export class LoyaltyProductOfferEntity {
	@PrimaryKey()
	id!: number;

	@ManyToOne({ entity: () => ProductEntity })
	product!: ProductEntity;

	@ManyToOne({ entity: () => DepartmentEntity })
	department!: DepartmentEntity;

	@Property({ columnType: 'int2' })
	qty!: number;

	@Property({ columnType: 'int2' })
	qtyReserve!: number;

	@Property({ columnType: 'int2' })
	qtyReserveTransit!: number;

	@Property({ columnType: 'int2' })
	qtyTransit!: number;
}
