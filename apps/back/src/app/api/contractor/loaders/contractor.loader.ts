import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { ContractorEntity } from '@ets/service';
import { EntityManager } from '@mikro-orm/postgresql';

/**
 * Contractor DataLoader - DataLoader для батчинга запросов контрагентов
 *
 * @description DataLoader для оптимизации запросов к базе данных через батчинг.
 * Вместо N отдельных запросов для каждого контрагента, группирует их в один запрос.
 * Используется в ResolveField методах резолверов для эффективного разрешения связей.
 *
 * Принципы работы:
 * - Собирает несколько запросов в один батч
 * - Выполняет один SQL запрос вместо N запросов
 * - Возвращает результаты в том же порядке, что и запросы
 * - Используется для разрешения связей в GraphQL через ResolveField
 */
@Injectable({ scope: Scope.REQUEST })
export class ContractorDataLoader {
	private contractorLoader: DataLoader<number, ContractorEntity | null>;
	private contractorsByClientLoader: DataLoader<number, ContractorEntity[]>;

	constructor(private em: EntityManager) {
		// Загрузка одного контрагента по ID
		this.contractorLoader = new DataLoader<number, ContractorEntity | null>(
			async (contractorIds: readonly number[]) => {
				const contractors = await this.em.find(
					ContractorEntity,
					{
						id: { $in: [...contractorIds] },
					},
					{
						populate: ['type', 'statusDebt'],
					},
				);

				const contractorMap = new Map(
					contractors.map(contractor => [contractor.id, contractor]),
				);

				return contractorIds.map(id => contractorMap.get(id) || null);
			},
		);

		// Загрузка массива контрагентов по clientId (через связку)
		this.contractorsByClientLoader = new DataLoader<number, ContractorEntity[]>(
			async (clientIds: readonly number[]) => {
				const contractors = await this.em.find(
					ContractorEntity,
					{
						clientContractors: { client: { id: { $in: [...clientIds] } } },
					},
					{
						populate: [
							'type',
							'statusDebt',
							'clientContractors',
							'clientContractors.client',
						],
					},
				);

				// Группируем контрагентов по clientId
				const contractorsByClientMap = new Map<number, ContractorEntity[]>();
				for (const contractor of contractors) {
					for (const clientContractor of contractor.clientContractors) {
						const clientId = clientContractor.client?.id;
						if (clientId) {
							if (!contractorsByClientMap.has(clientId)) {
								contractorsByClientMap.set(clientId, []);
							}
							contractorsByClientMap.get(clientId).push(contractor);
						}
					}
				}

				return clientIds.map(id => contractorsByClientMap.get(id) || []);
			},
		);
	}

	/**
	 * Получение DataLoader для контрагентов
	 *
	 * @returns DataLoader для загрузки контрагентов по ID
	 */
	contractor() {
		return this.contractorLoader;
	}

	/**
	 * Получение DataLoader для контрагентов по clientId
	 *
	 * @returns DataLoader для загрузки массива контрагентов по clientId
	 */
	contractorsByClient() {
		return this.contractorsByClientLoader;
	}
}
