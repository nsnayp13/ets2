import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

/**
 * Статус долга контрагента (cstmr.status_debt).
 */
@Entity({ schema: 'cstmr', tableName: 'status_debt' })
export class StatusDebtEntity {
	@PrimaryKey()
	id!: number;

	@Property({ length: 50, nullable: true })
	name?: string | null;

	@Property({ columnType: 'text', nullable: true })
	description?: string | null;

	// В части БД колонка priority отсутствует; держим поле как вычисляемое/временное,
	// чтобы не включать его в SQL select и не ломать контракт output.
	@Property({ persist: false, nullable: true })
	priority?: number | null;
}
