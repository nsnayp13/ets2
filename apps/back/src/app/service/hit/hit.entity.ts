import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { ProductEntity } from '../testEntity/product.entity';
import { AccountEntity } from '../entity/account.entity';
import { UserEntity } from '../user/user.entity';

@Entity({ schema: 'hstry', tableName: 'hit' })
export class HitEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@Property({ length: 300, nullable: true })
	text: string | null;

	@ManyToOne({ entity: () => ProductEntity, nullable: true })
	product: ProductEntity | null;

	@ManyToOne({ entity: () => AccountEntity, nullable: false, fieldName: 'customer_id' })
	account: AccountEntity;

	@Property({ length: 6, defaultRaw: 'now()', fieldName: 'dc' })
	dateCreate!: Date;

	// @Property({ columnType: 'inet', nullable: true })
	// ip?: unknown;

	@Property({ columnType: 'int2', nullable: true })
	type: number | null;

	// @Property({ nullable: true, default: false })
	// mobile: boolean | null = false;

	@ManyToOne({ entity: () => UserEntity, nullable: true, fieldName: 'manager_id' })
	user: UserEntity | null;

	@Property({ nullable: true })
	inStock: boolean;

	@Property({ nullable: true })
	qtyBestOffer: number | null;

	@Property({ columnType: 'numeric', nullable: true })
	priceBestOffer: string | null;

	// @ManyToMany({entity: () => CatalogLevel, joinColumn: 'hit_id', inverseJoinColumn: 'catalog_level_id'})
	// catalog = new Collection<CatalogLevel>(this);
}
