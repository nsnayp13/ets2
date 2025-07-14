import { Entity, ManyToOne, PrimaryKey, Property, Unique } from '@mikro-orm/core';
import { BonusPersonEntity } from './bonus-person.entity';
import { BrandEntity } from '../testEntity/brand.entity';

@Entity({ schema: 'public', tableName: 'bonus_person_brand_rate' })
@Unique({
	name: 'bonus_person_brand_rate_bonus_person_id_brand_id_key',
	properties: ['bonusPerson', 'brand'],
})
export class BonusPersonBrandRateEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => BonusPersonEntity, fieldName: 'bonus_person_id' })
	bonusPerson!: BonusPersonEntity;

	@ManyToOne({ entity: () => BrandEntity, fieldName: 'brand_id' })
	brand!: BrandEntity;

	@Property()
	rate!: number;
}
