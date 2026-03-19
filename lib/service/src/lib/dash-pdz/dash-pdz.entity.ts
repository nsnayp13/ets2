import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { ClientEntity } from '../entity/client.entity';
import { ContractorEntity } from '../entity/contractor.entity';
import { DashPdzStatusEntity } from './dash-pdz-status.entity';

@Entity({ schema: 'public', tableName: 'dash_pdz' })
export class DashPdzEntity {
	@PrimaryKey({ columnType: 'bigint' })
	id!: number;

	@ManyToOne({
		entity: () => ClientEntity,
		fieldName: 'company_department_id',
	})
	companyDepartment!: ClientEntity;

	/** Контрагент (cstmr.requisite), по названию формируется TITLE сделки в Bitrix */
	@ManyToOne({
		entity: () => ContractorEntity,
		fieldName: 'contractor_id',
		nullable: true,
	})
	contractor?: ContractorEntity | null;

	@Property({
		columnType: 'jsonb',
		nullable: true,
		type: 'json',
	})
	info?: Record<string, unknown> | null;

	@ManyToOne({
		entity: () => DashPdzStatusEntity,
		fieldName: 'dash_pdz_status_id',
	})
	status!: DashPdzStatusEntity;

	@Property({ columnType: 'numeric', precision: 18, scale: 2, default: 0 })
	pdz!: string;

	@Property({ columnType: 'numeric', precision: 18, scale: 2, default: 0 })
	odz!: string;

	@Property({
		columnType: 'timestamp',
		fieldName: 'dm',
		defaultRaw: 'now()',
	})
	dm!: Date;

	@Property({ columnType: 'int2', fieldName: 'days_past_due' })
	daysPastDue!: number;

	@Property({
		columnType: 'jsonb',
		nullable: true,
	})
	/** Данные синхронизации с Bitrix: dealId, последние отправленные statusId, pdz (для сравнения) */
	bitrix?: {
		dealId: string;
		statusId?: number;
		/** Значение pdz, отправленное в Bitrix (OPPORTUNITY), для сравнения при выборке */
		pdz?: number;
	} | null;
}
