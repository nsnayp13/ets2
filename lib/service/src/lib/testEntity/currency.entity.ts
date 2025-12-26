import { Entity, PrimaryKey, Property, EntityRepositoryType } from '@mikro-orm/core';
import { CurrencyRepository } from './currency.repository';

@Entity({ schema: 'prdt', tableName: '_d_currency', repository: () => CurrencyRepository })
export class CurrencyEntity {
	@PrimaryKey({ length: 3 })
	code!: string;

	@Property({ length: 250, nullable: true })
	name?: string;

	@Property({ type: 'decimal', precision: 10, scale: 4, nullable: false, default: 1 })
	rate!: number;

	@Property({ type: 'timestamp', nullable: false, defaultRaw: 'now()' })
	dt!: Date;

	@Property({ type: 'integer', nullable: false, unique: true })
	currencyCode!: number;

	[EntityRepositoryType]?: CurrencyRepository;
}
