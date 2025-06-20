import { Entity, ManyToOne, PrimaryKey, Property, Ref, Unique } from '@mikro-orm/core';
import { BonusPerson } from './BonusPerson';
import { Brand } from './Brand';

@Entity()
// @Unique({name: 'bonus_person_brand_rate_bonus_person_id_brand_id_key', properties: ['bonusPerson', 'brand']})
export class BonusPersonBrandRate {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => BonusPerson, ref: true })
	bonusPerson!: Ref<BonusPerson>;

	@ManyToOne({ entity: () => Brand, ref: true })
	brand!: Ref<Brand>;

	@Property()
	rate!: number;
}
