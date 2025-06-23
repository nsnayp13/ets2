import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { Basket } from './Basket';
import { LoyaltyProductOffer } from './LoyaltyProductOffer';

@Entity()
export class LoyaltyProductBasket {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => Basket })
	basket!: Basket;

	@ManyToOne({ entity: () => LoyaltyProductOffer })
	loyaltyProductOffer!: LoyaltyProductOffer;

	@Property()
	price!: number;

	@Property({ columnType: 'int2' })
	qty!: number;
}
