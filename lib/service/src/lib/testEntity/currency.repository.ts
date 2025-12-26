import { EntityRepository } from '@mikro-orm/core';
import { CurrencyEntity } from './currency.entity';

export class CurrencyRepository extends EntityRepository<CurrencyEntity> {
	/**
	 * Получить все валюты, отсортированные по названию
	 */
	async findAllSorted(): Promise<CurrencyEntity[]> {
		return this.find({}, { orderBy: { name: 'asc' } });
	}

	/**
	 * Получить валюту по коду
	 */
	async findByCode(code: string): Promise<CurrencyEntity | null> {
		return this.findOne({ code });
	}
}
