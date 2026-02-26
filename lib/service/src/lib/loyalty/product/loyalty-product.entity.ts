import { Collection, Entity, OneToMany, PrimaryKey, Property } from '@mikro-orm/core';
import { LoyaltyProductParamEntity } from './loyalty-product-param.entity';
import { LoyaltyProductImagesEntity } from './loyalty-product-images.entity';
import { LoyaltyProductRepository } from './loyalty-product.repository';

@Entity({
	schema: 'public',
	tableName: 'loyalty_product',
	repository: () => LoyaltyProductRepository,
})
export class LoyaltyProductEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@Property()
	name!: string;

	@Property({ columnType: 'text', nullable: true })
	description?: string;

	@Property()
	price!: number;

	@Property()
	enabled!: boolean;

	@Property()
	selfmade = false;

	@Property({ nullable: true, default: false })
	onOrder = false;

	@Property()
	basketProgram = false;

	@Property()
	basketProgramMinSum?: number;

	@Property({ nullable: true })
	typeId?: number;

	@Property({ nullable: true, default: 1 })
	max?: number = 1;

	@Property({ type: 'integer[]', nullable: true, default: null })
	fileIds: number[] | null = null;

	@OneToMany(() => LoyaltyProductParamEntity, lp => lp.loyaltyProduct)
	loyaltyProductParams = new Collection<LoyaltyProductParamEntity>(this);

	@OneToMany(() => LoyaltyProductImagesEntity, lp => lp.loyaltyProduct)
	images = new Collection<LoyaltyProductImagesEntity>(this);
}
