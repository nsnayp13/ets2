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

	@Property({ type: 'smallint', nullable: true })
	priority?: number | null;
}
