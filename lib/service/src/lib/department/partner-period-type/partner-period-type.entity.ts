import { Entity, PrimaryKey, Property } from '@mikro-orm/core';
import { PartnerPeriodTypeRepository } from './partner-period-type.repository';

@Entity({
	schema: 'partner',
	tableName: 'partner_period_type',
	repository: () => PartnerPeriodTypeRepository,
})
export class PartnerPeriodTypeEntity {
	@PrimaryKey({ type: 'smallint' })
	id!: number;

	@Property({ length: 150 })
	name!: string;
}
