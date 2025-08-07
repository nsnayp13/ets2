import { Entity, OneToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { CompanyEntity } from '../entity/company.entity';

@Entity({ schema: 'public', tableName: 'loyalty' })
export class LoyaltyEntity {
	@PrimaryKey()
	id!: number;

	@OneToOne({ entity: () => CompanyEntity, inversedBy: 'loyalty' })
	company!: CompanyEntity;

	@Property()
	enabled!: boolean;
}
