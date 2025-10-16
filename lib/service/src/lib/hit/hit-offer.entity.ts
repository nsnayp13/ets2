import { Entity, Index, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { HitEntity } from './hit.entity';
import { OfferEntity } from '../offer/offer.entity';
import { HitOfferRepository } from './hit-offer.repository';

@Entity({ schema: 'hstry', tableName: 'hit_offer', repository: () => HitOfferRepository })
export class HitOffer {
	@ManyToOne({
		entity: () => HitEntity,
	})
	hit!: HitEntity;

	// @ManyToOne({
	// 	entity: () => ProductEntity,
	// 	nullable: true,
	// })
	// product?: ProductEntity;

	@Property({ columnType: 'float8', nullable: false })
	price: number;

	// @Property({ columnType: 'float8', nullable: true })
	// coefCalculated?: string;

	// @Property({ columnType: 'float8', nullable: true })
	// coefMinMarkup?: string;

	@Index({ name: 'hit_offer_idx_srok' })
	@Property({ nullable: true })
	srok?: number;

	@Property({ nullable: true })
	rest?: number;

	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	// @Property({ columnType: 'float8', nullable: true })
	// coefPartner?: string;

	@ManyToOne({
		entity: () => OfferEntity,
	})
	offer!: OfferEntity;
}
