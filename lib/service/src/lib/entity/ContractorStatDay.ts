import { Entity, ManyToOne, PrimaryKey, Property, Unique } from '@mikro-orm/core';
import { Partner } from './Partner';
import { Requisite } from './Requisite';

@Entity({ schema: 'reports' })
@Unique({ name: 'contractor_stat_day_idx', properties: ['period', 'department', 'contractor'] })
export class ContractorStatDay {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@Property({ columnType: 'date' })
	period!: string;

	@ManyToOne({
		entity: () => Requisite,

		index: 'contractor_stat_day_idx1',
	})
	contractor!: Requisite;

	@ManyToOne({ entity: () => Partner })
	department!: Partner;

	@Property({ columnType: 'numeric', nullable: true })
	saleSum?: string;

	@Property({ columnType: 'numeric', nullable: true })
	saleCostSum?: string;

	@Property({ columnType: 'numeric', nullable: true })
	accountsReceivable?: string;

	@Property({ columnType: 'numeric', nullable: true })
	outstandingReceivables?: string;

	@Property({ columnType: 'numeric', nullable: true })
	forthcomingReceivables?: string;

	@Property({ nullable: true })
	daysAccountsReceivable?: number;

	@Property({ nullable: true })
	daysPastDue?: number;

	@Property({ columnType: 'numeric', nullable: true })
	cashInflow?: string;
}
