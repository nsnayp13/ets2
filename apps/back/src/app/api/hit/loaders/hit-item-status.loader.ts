import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { EntityManager } from '@mikro-orm/postgresql';
import { ItemEntity } from '@ets/service';

/**
 * Hit Item Status DataLoader - DataLoader для проверки наличия ItemEntity для Hit
 *
 * @description DataLoader для оптимизации запросов к базе данных через батчинг.
 * Вместо N отдельных запросов для каждого hit, группирует их в один запрос.
 * Используется в ResolveField методах резолверов для эффективного разрешения связей.
 *
 * Принципы работы:
 * - Собирает несколько запросов в один батч
 * - Выполняет один SQL запрос вместо N запросов
 * - Возвращает результаты в том же порядке, что и запросы
 * - Используется для разрешения связей в GraphQL через ResolveField
 * - Проверяет наличие ItemEntity по hitId с условием на orderId
 */
@Injectable({ scope: Scope.REQUEST })
export class HitItemStatusDataLoader {
	private isInBasketLoader: DataLoader<number, boolean>;
	private isInOrderLoader: DataLoader<number, boolean>;

	constructor(private em: EntityManager) {
		// Загрузка информации о наличии ItemEntity в корзине (без orderId)
		this.isInBasketLoader = new DataLoader<number, boolean>(
			async (hitIds: readonly number[]) => {
				if (!hitIds.length) return [];

				// Выполняем один SQL-запрос для всех hitIds с условием на null order
				const items = await this.em.find(
					ItemEntity,
					{
						hit: { $in: [...hitIds] },
						order: null, // Без orderId - значит в корзине
					},
					{ populate: ['hit'] },
				);

				// Создаем Set с hitId, у которых есть items в корзине
				const hitsInBasket = new Set<number>();
				for (const item of items) {
					const hitId = item.hit?.id;
					if (hitId) {
						hitsInBasket.add(hitId);
					}
				}

				// Возвращаем результаты в том же порядке, что и входные ключи
				return hitIds.map(hitId => hitsInBasket.has(hitId));
			},
		);

		// Загрузка информации о наличии ItemEntity в заказе (с orderId)
		this.isInOrderLoader = new DataLoader<number, boolean>(
			async (hitIds: readonly number[]) => {
				if (!hitIds.length) return [];

				// Выполняем один SQL-запрос для всех hitIds с условием на не null order
				const items = await this.em.find(
					ItemEntity,
					{
						hit: { $in: [...hitIds] },
						order: { $ne: null }, // С orderId - значит в заказе
					},
					{ populate: ['hit'] },
				);

				// Создаем Set с hitId, у которых есть items в заказах
				const hitsInOrder = new Set<number>();
				for (const item of items) {
					const hitId = item.hit?.id;
					if (hitId) {
						hitsInOrder.add(hitId);
					}
				}

				// Возвращаем результаты в том же порядке, что и входные ключи
				return hitIds.map(hitId => hitsInOrder.has(hitId));
			},
		);
	}

	/**
	 * Получение DataLoader для проверки наличия ItemEntity в корзине
	 *
	 * @returns DataLoader для проверки наличия ItemEntity в корзине для каждого hit
	 */
	isInBasket() {
		return this.isInBasketLoader;
	}

	/**
	 * Получение DataLoader для проверки наличия ItemEntity в заказе
	 *
	 * @returns DataLoader для проверки наличия ItemEntity в заказе для каждого hit
	 */
	isInOrder() {
		return this.isInOrderLoader;
	}
}
