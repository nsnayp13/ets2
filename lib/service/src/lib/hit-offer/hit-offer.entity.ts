import { Entity, Index, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { HitEntity } from '../hit/hit.entity';
import { OfferEntity } from '../offer/offer.entity';
import { HitOfferRepository } from './hit-offer.repository';
import { HitOfferID } from './hit-offer.types';

@Entity({ schema: 'hstry', tableName: 'hit_offer', repository: () => HitOfferRepository })
export class HitOfferEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: HitOfferID;

	@ManyToOne({
		entity: () => HitEntity,
	})
	hit!: HitEntity;

	@Property({ columnType: 'float8', nullable: false })
	price: number;

	@Index({ name: 'hit_offer_idx_srok' })
	@Property({ nullable: true })
	srok?: number;

	@Property({ nullable: true })
	rest?: number;

	@ManyToOne({
		entity: () => OfferEntity,
	})
	offer!: OfferEntity;
}
