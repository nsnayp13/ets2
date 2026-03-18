import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { EntityManager } from '@mikro-orm/postgresql';
import { LoyaltyProductParamEntity } from '@ets/service';

export interface LoyaltyProductParamOrderStatItem {
	id: string;
	name: string;
	param: string | null;
}

/**
 * DataLoader для загрузки LoyaltyProductParam по id с именем продукта (loyaltyProduct.name)
 * для отчёта заказов лояльности. Батчит запросы и возвращает { id, name, param }.
 */
@Injectable({ scope: Scope.REQUEST })
export class LoyaltyProductParamOrderStatLoader {
	constructor(private readonly em: EntityManager) {}

	private loader: DataLoader<string, LoyaltyProductParamOrderStatItem | null> | null = null;

	getLoad(): DataLoader<string, LoyaltyProductParamOrderStatItem | null> {
		if (!this.loader) {
			this.loader = new DataLoader<string, LoyaltyProductParamOrderStatItem | null>(
				async (ids: readonly string[]) => {
					const validIds = [...new Set(ids.filter(id => id != null && id !== ''))];
					if (validIds.length === 0) {
						return ids.map(() => null);
					}
					const entities = await this.em.find(
						LoyaltyProductParamEntity,
						{ id: { $in: validIds } },
						{ populate: ['loyaltyProduct'] },
					);
					const map = new Map<string, LoyaltyProductParamOrderStatItem>();
					for (const e of entities) {
						const name = e.loyaltyProduct?.name ?? '';
						map.set(String(e.id), {
							id: String(e.id),
							name,
							param: e.paramValue ?? null,
						});
					}
					return ids.map(id => map.get(String(id)) ?? null);
				},
			);
		}
		return this.loader;
	}
}
