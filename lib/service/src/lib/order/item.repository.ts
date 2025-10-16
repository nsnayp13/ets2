import { EntityRepository } from '@mikro-orm/postgresql';
import { ItemEntity } from './item.entity';

export class ItemRepository extends EntityRepository<ItemEntity> {
	/**
	 * Поиск элемента по ID
	 *
	 * @param id - ID элемента
	 * @returns Promise<ItemEntity | null> - Найденный элемент или null
	 */
	async findById(id: number): Promise<ItemEntity | null> {
		return this.findOne({ id });
	}

	/**
	 * Поиск элементов по корзине
	 *
	 * @param basketId - ID корзины
	 * @returns Promise<ItemEntity[]> - Список элементов
	 */
	async findByBasket(basketId: number): Promise<ItemEntity[]> {
		return this.find({ basket: { id: basketId } });
	}

	/**
	 * Поиск элементов по офферу
	 *
	 * @param offerId - ID оффера
	 * @returns Promise<ItemEntity[]> - Список элементов
	 */
	async findByOffer(offerId: number): Promise<ItemEntity[]> {
		return this.find({ offer: { id: offerId } });
	}

	/**
	 * Поиск элементов по статусу
	 *
	 * @param statusCode - Код статуса
	 * @returns Promise<ItemEntity[]> - Список элементов
	 */
	async findByStatus(statusCode: string): Promise<ItemEntity[]> {
		return this.find({ status: { code: statusCode } });
	}
}
