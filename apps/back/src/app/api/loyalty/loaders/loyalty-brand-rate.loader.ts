import { Injectable, Scope } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import DataLoader from 'dataloader';
import { LoyaltyBrandRateEntity } from '@ets/service';

/**
 * LoyaltyBrandRateDataLoader - DataLoader для загрузки ставок вознаграждения по брендам для программ лояльности
 *
 * @description DataLoader для эффективной загрузки ставок вознаграждения по брендам для программ лояльности.
 * Решает проблему N+1 запросов при загрузке ставок для множества программ лояльности.
 */
@Injectable({ scope: Scope.REQUEST })
export class LoyaltyBrandRateDataLoader {
	private brandRatesLoader: DataLoader<number, LoyaltyBrandRateEntity[]>;

	constructor(private readonly em: EntityManager) {
		this.brandRatesLoader = new DataLoader<number, LoyaltyBrandRateEntity[]>(
			async (loyaltyIds: readonly number[]) => {
				// Загружаем все ставки для всех программ лояльности одним запросом
				const brandRates = await this.em.find(LoyaltyBrandRateEntity, {
					loyalty: { id: { $in: [...loyaltyIds] } },
				});

				// Популируем только brand, loyalty не нужен (используем ID из ключа)
				if (brandRates.length > 0) {
					await this.em.populate(brandRates, ['brand']);
				}

				// Группируем ставки по программам лояльности
				const brandRatesByLoyalty = new Map<number, LoyaltyBrandRateEntity[]>();

				// Инициализируем пустые массивы для всех программ лояльности
				loyaltyIds.forEach(loyaltyId => {
					brandRatesByLoyalty.set(loyaltyId, []);
				});

				// Заполняем ставки для каждой программы лояльности
				// Используем FK напрямую из Reference, без загрузки loyalty
				brandRates.forEach(brandRate => {
					// Доступ к .id через Reference не вызывает запрос к БД
					const loyaltyId = brandRate.loyalty.id;
					const existingRates = brandRatesByLoyalty.get(loyaltyId) || [];
					existingRates.push(brandRate);
					brandRatesByLoyalty.set(loyaltyId, existingRates);
				});

				// Возвращаем ставки в том же порядке, что и входные loyaltyIds
				return loyaltyIds.map(loyaltyId => brandRatesByLoyalty.get(loyaltyId) || []);
			},
		);
	}

	/**
	 * Возвращает DataLoader для загрузки ставок вознаграждения по брендам
	 *
	 * @returns DataLoader<number, LoyaltyBrandRateEntity[]>
	 */
	brandRatesByLoyalty(): DataLoader<number, LoyaltyBrandRateEntity[]> {
		return this.brandRatesLoader;
	}
}
