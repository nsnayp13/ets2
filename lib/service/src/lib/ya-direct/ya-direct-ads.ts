import { Entity, OneToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { ProductEntity } from '../product/product.entity';

@Entity({ schema: 'public' })
export class YaDirectAds {
	@PrimaryKey()
	id!: number;

	@OneToOne(() => ProductEntity, { nullable: false, fieldName: 'product_id' })
	product: ProductEntity;

	@Property({ nullable: true, fieldName: 'partner_id' })
	departmentId: number | null;

	@Property({ nullable: true })
	companyId: number | null;

	@Property({ nullable: true })
	groupId: number | null;

	@Property({ nullable: true })
	adId: number | null;

	@Property({ nullable: true, type: 'array' })
	keywordsIds: number[] | null;

	@Property({ nullable: false, default: false })
	active = false;

	@Property({ nullable: false, default: false })
	handStopped = false;
}
