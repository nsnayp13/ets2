import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { OfferEntity } from '../offer/offer.entity';
import { AccountEntity } from '../account/account.entity';
import { OrderEntity } from '../order/order.entity';
import { BasketEntity } from '../order/basket.entity';
import { ItemStatusEntity } from './item-status.entity';
import { HitEntity } from '../hit/hit.entity';
import { ItemRepository } from './item.repository';

@Entity({ schema: 'ordr', tableName: 'item', repository: () => ItemRepository })
export class ItemEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: number;

	@ManyToOne({
		entity: () => ItemStatusEntity,
		nullable: false,
	})
	status?: ItemStatusEntity;

	@Property({ length: 6, nullable: true, defaultRaw: 'now()', fieldName: 'dc' })
	dateCreate?: Date;

	// @Property({ length: 6, nullable: true, defaultRaw: 'now()' })
	// dm?: Date;

	@ManyToOne({
		entity: () => OfferEntity,
		nullable: false,
	})
	offer: OfferEntity;

	@ManyToOne({
		entity: () => AccountEntity,
		fieldName: 'customer_id',
	})
	account!: AccountEntity;

	@Property({ nullable: true })
	qty?: number;
	//
	// @Property({ columnType: 'numeric', nullable: true })
	// discountCoef?: string;

	@ManyToOne({
		entity: () => OrderEntity,
		nullable: true,
	})
	order?: OrderEntity;

	@Property({ columnType: 'float8', nullable: false })
	price: number;

	// @Property({ length: 6, nullable: true })
	// hitDc?: Date;

	@ManyToOne({
		entity: () => BasketEntity,
		nullable: true,
		fieldName: 'basket_id',
	})
	basket?: BasketEntity | null;

	@ManyToOne({
		entity: () => HitEntity,
		nullable: true,
	})
	hit?: HitEntity;

	@Property({ nullable: true, default: false, fieldName: 'is_fly' })
	avia?: boolean;

	// @Index({ name: 'item_idx_product_id' })
	// @Property({ columnType: 'int8', nullable: true })
	// productId?: string;
	//
	// @Property({ columnType: 'int8', nullable: true })
	// percItemId?: string;
	//
	// @Property({ default: false })
	// isFly = false;
	//
	// @Property({ fieldName: 'status_1c', length: 50, nullable: true })
	// status1c?: string;
	//
	// @Property({ columnType: 'int8', nullable: true })
	// numberListItemId?: string;
}
