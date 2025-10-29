import {
	Collection,
	Entity,
	ManyToOne,
	OneToMany,
	OneToOne,
	PrimaryKey,
	Property,
} from '@mikro-orm/core';
import { ProductEntity } from '../product/product.entity';
import { AccountEntity } from '../account/account.entity';
import { UserEntity } from '../user/user.entity';
import { HitOfferEntity } from '../hit-offer/hit-offer.entity';
import { HitCatalogEntity } from '../hit-catalog/hit-catalog.entity';
import { HitRepository } from './hit.repository';

@Entity({ schema: 'hstry', tableName: 'hit', repository: () => HitRepository })
export class HitEntity {
	@PrimaryKey()
	id!: number;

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

	@OneToMany(() => HitOfferEntity, hitOffer => hitOffer.hit)
	hitOffers = new Collection<HitOfferEntity>(this);

	@OneToOne(() => HitCatalogEntity, hitCatalog => hitCatalog.hit, { nullable: true })
	hitCatalog?: HitCatalogEntity | null;

	// @ManyToMany({entity: () => CatalogLevel, joinColumn: 'hit_id', inverseJoinColumn: 'catalog_level_id'})
	// catalog = new Collection<CatalogLevel>(this);
}
