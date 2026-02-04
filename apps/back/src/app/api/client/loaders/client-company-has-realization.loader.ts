import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { ClientEntity } from '@ets/service';
import { EntityManager } from '@mikro-orm/postgresql';

/**
 * Client Company Has Realization DataLoader - DataLoader для проверки наличия продаж у компании клиента
 *
 * @description DataLoader для оптимизации запросов к базе данных через батчинг.
 * Проверяет, есть ли хотя бы одна Realization у контрагентов всех клиентов компании.
 * Вместо N отдельных запросов для каждого клиента, группирует их в один запрос.
 *
 * Принципы работы:
 * - Собирает несколько запросов в один батч
 * - Выполняет один SQL запрос вместо N запросов
 * - Возвращает результаты в том же порядке, что и запросы
 * - Используется для разрешения связей в GraphQL через ResolveField
 * - Проверяет наличие Realization у контрагентов компании (не только клиента)
 */
@Injectable({ scope: Scope.REQUEST })
export class ClientCompanyHasRealizationDataLoader {
	private companyHasRealizationLoader: DataLoader<number, boolean>;

	constructor(private em: EntityManager) {
		// Проверка наличия продаж у компании для каждого client
		this.companyHasRealizationLoader = new DataLoader<number, boolean>(
			async (clientIds: readonly number[]) => {
				if (!clientIds.length) return [];

				// Получаем клиентов с их компаниями
				const clients = await this.em.find(ClientEntity, {
					id: { $in: [...clientIds] },
				});

				// Популируем связи для получения companyId
				if (clients.length > 0) {
					await this.em.populate(clients, ['company']);
				}

				// Создаем Map: clientId -> companyId
				const clientToCompanyMap = new Map<number, number>();
				const companyIds = new Set<number>();
				for (const client of clients) {
					const companyId = client.company?.id;
					if (companyId) {
						clientToCompanyMap.set(client.id, companyId);
						companyIds.add(companyId);
					}
				}

				if (companyIds.size === 0) {
					return clientIds.map(() => false);
				}

				// Проверяем наличие Realization для всех компаний одним запросом
				// Путь: Company -> Clients -> ClientContractors -> Contractors -> Realizations
				const companyHasRealizationMap = new Map<number, boolean>();

				// Инициализируем все компании как false
				for (const companyId of companyIds) {
					companyHasRealizationMap.set(companyId, false);
				}

				// Используем raw SQL для эффективной проверки EXISTS для всех компаний сразу
				const companyIdsArray = Array.from(companyIds);
				const result = await this.em.getConnection().execute(
					`
					SELECT DISTINCT cd.company_id as company_id
					FROM ordr.realization r
					INNER JOIN cstmr.requisite contractor ON r.contractor_id = contractor.id
					INNER JOIN cstmr.company_department_contractor cdc ON contractor.id = cdc.contractor_id
					INNER JOIN cstmr.company_department cd ON cdc.company_department_id = cd.id
					WHERE cd.company_id IN (${companyIdsArray.map(() => '?').join(',')})
				`,
					companyIdsArray,
				);

				// Отмечаем компании, у которых есть продажи
				for (const row of result) {
					const companyId = row.company_id;
					if (companyId) {
						companyHasRealizationMap.set(companyId, true);
					}
				}

				// Возвращаем результаты в том же порядке, что и входные ключи
				return clientIds.map(clientId => {
					const companyId = clientToCompanyMap.get(clientId);
					if (!companyId) return false;
					return companyHasRealizationMap.get(companyId) ?? false;
				});
			},
		);
	}

	/**
	 * Получение DataLoader для проверки наличия продаж у компании
	 *
	 * @returns DataLoader для проверки наличия Realization у контрагентов компании
	 */
	companyHasRealization() {
		return this.companyHasRealizationLoader;
	}
}
