import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { DepartmentEntity } from '../department.entity';
import { PartnerPeriodTypeEntity } from '../partner-period-type/partner-period-type.entity';
import { PartnerPeriodMapRepository } from './partner-period-map.repository';

@Entity({
	schema: 'partner',
	tableName: 'partner_period_map',
	repository: () => PartnerPeriodMapRepository,
})
export class PartnerPeriodMapEntity {
	@PrimaryKey()
	id!: number;

	@ManyToOne({ entity: () => PartnerPeriodTypeEntity, fieldName: 'period_type_id' })
	periodType!: PartnerPeriodTypeEntity;

	@ManyToOne({ entity: () => DepartmentEntity, fieldName: 'partner_id_from' })
	from!: DepartmentEntity;

	@ManyToOne({ entity: () => DepartmentEntity, fieldName: 'partner_id_to' })
	to!: DepartmentEntity;

	@Property()
	days!: number;
}
