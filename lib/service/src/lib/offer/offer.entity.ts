import { Entity, ManyToOne, PrimaryKey, Property, OneToMany } from '@mikro-orm/core';
import { PriceListEntity } from '../pricelist/price-list.entity';
import { ProductEntity } from '../product/product.entity';
import { Collection } from '@mikro-orm/core';
import { ItemEntity } from '../item/item.entity';
import { HitOfferEntity } from '../hit-offer/hit-offer.entity';
import { EntityRepositoryType } from '@mikro-orm/core';
import { OfferRepository } from './offer.repository';

@Entity({ schema: 'prdt', tableName: 'offer', repository: () => OfferRepository })
export class OfferEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: number;

	@Property({ length: 6, defaultRaw: 'now()', fieldName: 'dc' })
	dateCreate!: Date;

	// @Property({length: 6, defaultRaw: 'now()'})
	// dm!: Date;

	@ManyToOne({ entity: () => ProductEntity, nullable: false })
	product: ProductEntity;

	@ManyToOne({ fieldName: 'price_id', entity: () => PriceListEntity })
	priceList: PriceListEntity;

	@Property({ columnType: 'numeric', nullable: false })
	price: number;

	@Property({ columnType: 'numeric', nullable: true })
	cost?: string;

	@Property({ nullable: false })
	rest: number;

	@Property({ default: true, nullable: false })
	isActual = true;

	@Property({ length: 255, nullable: true })
	name: string | null;

	@Property({ columnType: 'numeric', nullable: true })
	weight: string | null;

	// @Property({columnType: 'int8', nullable: true})
	// brandId : string;

	// @Property({columnType: 'numeric', nullable: true})
	// costR ?: string;
	//
	// @Property({columnType: 'numeric', nullable: true})
	// pricePurchase ?: string;

	@Property({ nullable: true, type: 'numeric' })
	minPrice?: number | null;

	// @Property({nullable: true})
	// receiptNumber ?: string;

	// @Property({columnType: 'int2', nullable: true})
	// deliveryDaysOffer ?: number;

	// @Property({nullable: true, default: '0'})
	// docId ?: string;

	@Property({ default: 1, nullable: false })
	multQtySale = 1;

	@Property({ nullable: true, default: false, fieldName: 'is_shared' })
	isShared?: boolean = false;

	@OneToMany(() => ItemEntity, item => item.offer)
	items = new Collection<ItemEntity>(this);

	@OneToMany(() => HitOfferEntity, hitOffer => hitOffer.offer)
	hitOffers = new Collection<HitOfferEntity>(this);

	[EntityRepositoryType]?: OfferRepository;
}
