import { Injectable, Scope } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import DataLoader from 'dataloader';
import { BonusPersonBrandRateEntity } from '@ets/service';

/**
 * OzonBrandRateDataLoader - DataLoader для загрузки ставок вознаграждения по брендам
 *
 * @description DataLoader для эффективной загрузки ставок вознаграждения по брендам для бонусных лиц.
 * Решает проблему N+1 запросов при загрузке ставок для множества бонусных лиц.
 */
@Injectable({ scope: Scope.REQUEST })
export class OzonBrandRateDataLoader {
	private brandRatesLoader: DataLoader<string, BonusPersonBrandRateEntity[]>;

	constructor(private readonly em: EntityManager) {
		this.brandRatesLoader = new DataLoader<string, BonusPersonBrandRateEntity[]>(
			async (bonusPersonIds: readonly string[]) => {
				// Загружаем все ставки для всех бонусных лиц одним запросом
				const brandRates = await this.em.find(BonusPersonBrandRateEntity, {
					bonusPerson: { id: { $in: [...bonusPersonIds] } },
				});

				// Популируем только brand, bonusPerson не нужен (используем ID из ключа)
				if (brandRates.length > 0) {
					await this.em.populate(brandRates, ['brand']);
				}

				// Группируем ставки по бонусным лицам
				const brandRatesByBonusPerson = new Map<string, BonusPersonBrandRateEntity[]>();

				// Инициализируем пустые массивы для всех бонусных лиц
				bonusPersonIds.forEach(bonusPersonId => {
					brandRatesByBonusPerson.set(bonusPersonId, []);
				});

				// Заполняем ставки для каждого бонусного лица
				// Используем FK напрямую из Reference, без загрузки bonusPerson
				brandRates.forEach(brandRate => {
					// Доступ к .id через Reference не вызывает запрос к БД
					const bonusPersonId = brandRate.bonusPerson.id;
					const existingRates = brandRatesByBonusPerson.get(bonusPersonId) || [];
					existingRates.push(brandRate);
					brandRatesByBonusPerson.set(bonusPersonId, existingRates);
				});

				// Возвращаем ставки в том же порядке, что и входные bonusPersonIds
				return bonusPersonIds.map(
					bonusPersonId => brandRatesByBonusPerson.get(bonusPersonId) || [],
				);
			},
		);
	}

	/**
	 * Возвращает DataLoader для загрузки ставок вознаграждения по брендам
	 *
	 * @returns DataLoader<string, BonusPersonBrandRateEntity[]>
	 */
	brandRatesByBonusPerson(): DataLoader<string, BonusPersonBrandRateEntity[]> {
		return this.brandRatesLoader;
	}
}
