import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { CompanyEntity } from '../entity/company.entity';

@Entity({ schema: 'marketing', tableName: 'bonus_withdraw' })
export class BonusWithdrawEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => CompanyEntity, fieldName: 'company_id' })
	company!: CompanyEntity;

	@Property()
	bonus!: number;

	@Property({ length: 6, nullable: true })
	date?: Date;
}
