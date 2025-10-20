import { Entity, ManyToOne, PrimaryKey, Property, Ref } from '@mikro-orm/core';
import { ClientStatDayRepository } from './client-stat-day.repository';
import { ClientEntity } from '../../entity/client.entity';

@Entity({
	schema: 'reports',
	tableName: 'company_department_stat_day',
	repository: () => ClientStatDayRepository,
})
export class ClientStatDayEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@Property({ columnType: 'date' })
	period!: Date;

	@ManyToOne({
		entity: () => ClientEntity,
		index: 'company_department_stat_day_idx',
		ref: true,
	})
	companyDepartment!: Ref<ClientEntity>;

	@Property({ nullable: true })
	hitCount?: number;

	@Property({ columnType: 'numeric', nullable: true })
	hitSum?: string;

	@Property({ nullable: true })
	orderCount?: number;

	@Property({ columnType: 'numeric', nullable: true })
	orderSum?: string;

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

	@Property({ nullable: true })
	callCount?: number;

	@Property({ nullable: true })
	callDuration?: number;

	@Property({ columnType: 'numeric', nullable: true })
	cashInflow?: string;

	@Property({ nullable: true })
	taskCntManual?: number;

	@Property({ nullable: true })
	taskCntDoneManual?: number;

	@Property({ nullable: true })
	taskCntExpiredManual?: number;

	@Property({ nullable: true })
	taskCntAuto?: number;

	@Property({ nullable: true })
	taskCntDoneAuto?: number;

	@Property({ nullable: true })
	taskCntExpiredAuto?: number;

	@Property({ nullable: true })
	hitsCount?: number;

	@Property({ columnType: 'numeric', nullable: true })
	hitsPrice?: string;

	@Property({ nullable: true })
	hitsUniqCount?: number;

	@Property({ columnType: 'numeric', nullable: true })
	hitsUniqPrice?: string;

	@Property({ nullable: true })
	hitsNalCount?: number;

	@Property({ columnType: 'numeric', nullable: true })
	hitsNalPrice?: string;

	@Property({ nullable: true })
	hitsUniqNalCount?: number;

	@Property({ columnType: 'numeric', nullable: true })
	hitsUniqNalPrice?: string;

	@Property({ nullable: true })
	ordersCount?: number;

	@Property({ columnType: 'numeric', nullable: true })
	ordersSum?: string;

	@Property({ nullable: true })
	hitsOrderedCount?: number;

	@Property({ columnType: 'numeric', nullable: true })
	hitsOrderedSum?: string;

	@Property({ columnType: 'numeric', nullable: true })
	orderUniqNalPrice?: string;

	@Property({ nullable: true })
	hitsMobile?: number;

	@Property({ columnType: 'numeric', nullable: true })
	orderSumFast?: string;

	@Property({ columnType: 'numeric', nullable: true })
	hitsUniqNalPriceFast?: string;
}
