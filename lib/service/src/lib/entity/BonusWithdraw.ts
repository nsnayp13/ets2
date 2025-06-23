import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { Company } from './Company';

@Entity({ schema: 'marketing' })
export class BonusWithdraw {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => Company })
	company!: Company;

	@Property()
	bonus!: number;

	@Property({ length: 6, nullable: true })
	date?: Date;
}
