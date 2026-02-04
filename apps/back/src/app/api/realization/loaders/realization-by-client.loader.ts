import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { EntityManager } from '@mikro-orm/core';
import { RealizationEntity, RealizationService, RealizationFilterType } from '@ets/service';
import { RealizationFilterInputClientCtx } from '../model/realization-filter.input';

type RealizationsByClientKey = {
	clientId: number;
	filter?: RealizationFilterInputClientCtx | null;
};

/**
 * Realization By Client DataLoader
 *
 * @description Специализированный DataLoader для загрузки реализаций по clientId.
 * Батчит запросы для нескольких клиентов одновременно.
 * Поддерживает контекстную фильтрацию без поля clientIds.
 */
@Injectable({ scope: Scope.REQUEST })
export class RealizationByClientDataLoader {
	private realizationsByClientLoader: DataLoader<RealizationsByClientKey, RealizationEntity[]>;

	constructor(
		private readonly em: EntityManager,
		private readonly realizationService: RealizationService,
	) {
		this.realizationsByClientLoader = new DataLoader<
			RealizationsByClientKey,
			RealizationEntity[]
		>(async (keys: readonly RealizationsByClientKey[]) => {
			if (!keys.length) return [];

			const clientIds = keys.map(k => k.clientId);
			const filter = keys[0]?.filter;

			const serviceFilter: RealizationFilterType = {
				...filter,
				clientIds: [...clientIds],
			};

			const realizations = await this.realizationService.filter(serviceFilter);

			// Популировать связи для дальнейших мапперов при необходимости
			if (realizations && realizations.length > 0) {
				await this.em.populate(realizations, [
					'department',
					'author',
					'contractor',
					'client',
				]);
			}

			const map = new Map<number, RealizationEntity[]>();
			for (const realization of realizations) {
				const realizationClientId = realization.client?.id;
				if (realizationClientId) {
					if (!map.has(realizationClientId)) map.set(realizationClientId, []);
					map.get(realizationClientId).push(realization);
				}
			}

			return keys.map(k => map.get(k.clientId) || []);
		});
	}

	realizationsByClient() {
		return this.realizationsByClientLoader;
	}
}
