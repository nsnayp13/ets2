import { Entity, ManyToOne, PrimaryKey, Unique } from '@mikro-orm/core';
import { BonusPersonEntity } from './bonus-person.entity';
import { PartnerEntity } from '../department/partner.entity';

@Entity({ schema: 'public', tableName: 'bonus_person_department' })
@Unique({
	name: 'bonus_person_department_bonus_person_id_department_id_key',
	properties: ['bonusPerson', 'department'],
})
export class BonusPersonDepartmentEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => BonusPersonEntity, fieldName: 'bonus_person_id' })
	bonusPerson!: BonusPersonEntity;

	@ManyToOne({ entity: () => PartnerEntity, fieldName: 'department_id' })
	department!: PartnerEntity;
}
