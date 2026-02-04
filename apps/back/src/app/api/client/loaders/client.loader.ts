import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { ClientEntity, ClientRepository } from '@ets/service';
import { EntityManager } from '@mikro-orm/postgresql';

/**
 * Client DataLoader - DataLoader для батчинга запросов клиентов
 *
 * @description DataLoader для оптимизации запросов к базе данных через батчинг.
 * Вместо N отдельных запросов для каждого клиента, группирует их в один запрос.
 * Используется в ResolveField методах резолверов для эффективного разрешения связей.
 *
 * Принципы работы:
 * - Собирает несколько запросов в один батч
 * - Выполняет один SQL запрос вместо N запросов
 * - Возвращает результаты в том же порядке, что и запросы
 * - Используется для разрешения связей в GraphQL через ResolveField
 */
@Injectable({ scope: Scope.REQUEST })
export class ClientDataLoader {
	private clientLoader: DataLoader<number, ClientEntity | null>;
	private clientByAccountLoader: DataLoader<number, ClientEntity | null>;
	private clientsByCompanyLoader: DataLoader<number, ClientEntity[]>;

	constructor(
		private em: EntityManager,
		private clientRepository: ClientRepository,
	) {
		this.clientLoader = new DataLoader<number, ClientEntity | null>(
			async (clientIds: readonly number[]) => {
				const clients = await this.em.find(ClientEntity, {
					id: { $in: [...clientIds] },
				});

				const clientMap = new Map(clients.map(client => [client.id, client]));

				return clientIds.map(id => clientMap.get(id) || null);
			},
		);

		// Загрузка клиента по accountId через ClientRepository.filter
		this.clientByAccountLoader = new DataLoader<number, ClientEntity | null>(
			async (accountIds: readonly number[]) => {
				// ✅ Вызываем репозиторий напрямую для фильтрации
				const clients = await this.clientRepository.filter({
					accountIds: [...accountIds],
				});
				// Проверяем, что clients не пустой массив перед вызовом populate
				if (clients && clients.length > 0) {
					await this.em.populate(clients, ['clientAccounts', 'clientAccounts.account']);
				}

				// Создаем Map: accountId -> client
				const clientByAccountMap = new Map<number, ClientEntity>();
				if (clients && clients.length > 0) {
					for (const client of clients) {
						// Проходим по всем clientAccounts чтобы найти соответствие
						if (client.clientAccounts) {
							for (const clientAccount of client.clientAccounts) {
								const accountId = clientAccount.account?.id;

								if (accountId && accountIds.includes(accountId)) {
									clientByAccountMap.set(accountId, client);
								}
							}
						}
					}
				}

				return accountIds.map(accountId => clientByAccountMap.get(accountId) || null);
			},
		);

		// Загрузка клиентов по companyId через ClientRepository.filter
		this.clientsByCompanyLoader = new DataLoader<number, ClientEntity[]>(
			async (companyIds: readonly number[]): Promise<ClientEntity[][]> => {
				// ✅ Вызываем репозиторий напрямую для фильтрации
				const clients = await this.clientRepository.filter({
					companyIds: [...companyIds],
				});

				// Создаем Map: companyId -> clients[]
				const clientsByCompanyMap = new Map<number, ClientEntity[]>();
				for (const client of clients) {
					// ✅ Преобразуем company.id в число (MikroORM может вернуть строку)
					const companyId = Number(client.company?.id);
					if (companyId) {
						if (!clientsByCompanyMap.has(companyId)) {
							clientsByCompanyMap.set(companyId, []);
						}
						clientsByCompanyMap.get(companyId).push(client);
					}
				}

				return companyIds.map(companyId => clientsByCompanyMap.get(companyId) || []);
			},
		);
	}

	/**
	 * Получение DataLoader для клиентов
	 *
	 * @returns DataLoader для загрузки клиентов по ID
	 */
	client() {
		return this.clientLoader;
	}

	/**
	 * Получение DataLoader для клиентов по accountId
	 *
	 * @returns DataLoader для загрузки клиента по accountId через ClientRepository.filter
	 */
	clientByAccount() {
		return this.clientByAccountLoader;
	}

	/**
	 * Получение DataLoader для клиентов по companyId
	 *
	 * @returns DataLoader для загрузки клиентов по companyId через ClientRepository.filter
	 */
	clientsByCompany() {
		return this.clientsByCompanyLoader;
	}

	/**
	 * Очистка кэша DataLoader для клиентов компании
	 * Используется после создания/удаления клиента, чтобы обновить кэш
	 *
	 * @param companyId - ID компании, для которой нужно очистить кэш
	 */
	clearClientsByCompanyCache(companyId: number): void {
		this.clientsByCompanyLoader.clear(companyId);
	}
}
