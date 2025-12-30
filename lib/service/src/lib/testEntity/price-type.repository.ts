import { EntityRepository } from '@mikro-orm/core';
import { PriceTypeEntity } from './price-type.entity';

export class PriceTypeRepository extends EntityRepository<PriceTypeEntity> {
	/**
	 * Получить все типы цен, отсортированные по названию
	 */
	async findAllSorted(): Promise<PriceTypeEntity[]> {
		return this.find({ visible: true }, { orderBy: { name: 'asc' } });
	}

	/**
	 * Получить тип цены по ID
	 */
	async findById(id: number): Promise<PriceTypeEntity | null> {
		return this.findOne({ id, visible: true });
	}
}
