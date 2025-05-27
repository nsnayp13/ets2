import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { OfferEntity } from '../offer/offer.entity';
import { AccountEntity } from '../entity/account.entity';
import { OrderEntity } from './order.entity';

@Entity({ schema: 'ordr', tableName: 'item' })
export class ItemEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: number;

	// @ManyToOne({
	// 	entity: () => DItemStatus,
	// 	nullable: true,
	// 	index: 'item_idx_status_code',
	// })
	// status?: DItemStatus;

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

	// @ManyToOne({
	// 	entity: () => Basket,
	// 	nullable: true,
	// })
	// basket?: Basket;

	// @ManyToOne({
	// 	entity: () => Hit,
	// 	nullable: true,
	// 	index: 'item_idx_hit_id',
	// 	ref: true,
	// })
	// hit?: Ref<Hit>;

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
