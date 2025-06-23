import { Entity, ManyToOne, PrimaryKey, Ref, Unique } from '@mikro-orm/core';
import { BonusPerson } from './BonusPerson';
import { Partner } from './Partner';

@Entity()
// @Unique({
//   name: 'bonus_person_department_bonus_person_id_department_id_key',
//   properties: ['bonusPerson', 'department'],
// })
export class BonusPersonDepartment {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => BonusPerson, ref: true })
	bonusPerson!: Ref<BonusPerson>;

	@ManyToOne({ entity: () => Partner, ref: true })
	department!: Ref<Partner>;
}
