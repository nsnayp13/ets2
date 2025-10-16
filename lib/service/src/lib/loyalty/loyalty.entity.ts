import { Entity, OneToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { CompanyEntity } from '../entity/company.entity';
import { LoyaltyRepository } from './loyalty.repository';

@Entity({ schema: 'public', tableName: 'loyalty', repository: () => LoyaltyRepository })
export class LoyaltyEntity {
	@PrimaryKey()
	id!: number;

	@OneToOne({ entity: () => CompanyEntity, inversedBy: 'loyalty' })
	company!: CompanyEntity;

	@Property()
	enabled!: boolean;
}
