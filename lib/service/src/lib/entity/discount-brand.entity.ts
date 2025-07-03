import { Entity, ManyToOne, PrimaryKey, Property, EntityRepositoryType } from '@mikro-orm/core';
import { AccountEntity } from '../account/account.entity';
import { BrandEntity } from '../testEntity/brand.entity';
import { DiscountEntity } from '../testEntity/discount.entity';
import { DiscountBrandRepository } from './discount-brand.repository';

@Entity({
	schema: 'cstmr',
	tableName: 'discount_by_brand',
	repository: () => DiscountBrandRepository,
})
export class DiscountBrandEntity {
	@PrimaryKey()
	id!: number;

	@ManyToOne({ entity: () => AccountEntity, nullable: false, fieldName: 'customer_id' })
	account: AccountEntity;

	@ManyToOne({ entity: () => BrandEntity, nullable: false, fieldName: 'brand_id' })
	brand: BrandEntity;

	@ManyToOne({ entity: () => DiscountEntity, nullable: false, fieldName: 'discount_type_id' })
	discount: DiscountEntity;

	@Property({ default: false, nullable: false })
	active = false;

	@ManyToOne({ entity: () => DiscountEntity, nullable: true, fieldName: 'discount_type_new_id' })
	discountNew?: DiscountEntity;

	[EntityRepositoryType]?: DiscountBrandRepository;
}
