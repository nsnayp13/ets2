import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { AccountRepository } from '@ets/service';
import { EntityManager } from '@mikro-orm/postgresql';

/**
 * Client Account First Date DataLoader - DataLoader для получения самого раннего account для каждого client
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
 * - Находит самый ранний account по dateCreate для каждого client
 */
@Injectable({ scope: Scope.REQUEST })
export class ClientAccountFirstDateDataLoader {
	private accountFirstDateLoader: DataLoader<number, Date | null>;
	private firstAccountSourceIdLoader: DataLoader<number, number | null>;

	constructor(
		private em: EntityManager,
		private accountRepository: AccountRepository,
	) {
		// Загрузка самого раннего account по dateCreate для каждого client
		this.accountFirstDateLoader = new DataLoader<number, Date | null>(
			async (clientIds: readonly number[]) => {
				if (!clientIds.length) return [];

				// Используем Repository для получения аккаунтов с фильтром по clientIds
				const accounts = await this.accountRepository.filter({
					clientIds: [...clientIds],
				});

				// Популируем связи для получения clientId
				if (accounts.length > 0) {
					await this.em.populate(accounts, ['clientAccount', 'clientAccount.client']);
				}

				// Группируем аккаунты по clientId и находим самый ранний dateCreate
				const dateMap = new Map<number, Date | null>();
				for (const account of accounts) {
					const clientId = account.clientAccount?.client?.id;
					if (clientId && account.dateCreate) {
						const existingDate = dateMap.get(clientId);
						if (!existingDate || account.dateCreate < existingDate) {
							dateMap.set(clientId, account.dateCreate);
						}
					}
				}

				// Возвращаем результаты в том же порядке, что и входные ключи
				return clientIds.map(clientId => dateMap.get(clientId) || null);
			},
		);

		// source_id из первой регистрации (аккаунта по dateCreate), где source_id заполнен
		this.firstAccountSourceIdLoader = new DataLoader<number, number | null>(
			async (clientIds: readonly number[]) => {
				if (!clientIds.length) return [];

				const accounts = await this.accountRepository.filter({
					clientIds: [...clientIds],
				});

				if (accounts.length > 0) {
					await this.em.populate(accounts, ['clientAccount', 'clientAccount.client']);
				}

				// Для каждого clientId — первый по dateCreate аккаунт с непустым sourceId
				const byClient = new Map<number, { dateCreate: Date; sourceId: number }[]>();
				for (const account of accounts) {
					const clientId = account.clientAccount?.client?.id;
					if (
						clientId != null &&
						account.sourceId != null &&
						account.dateCreate != null
					) {
						let list = byClient.get(clientId);
						if (!list) {
							list = [];
							byClient.set(clientId, list);
						}
						list.push({ dateCreate: account.dateCreate, sourceId: account.sourceId });
					}
				}
				const resultMap = new Map<number, number | null>();
				for (const [clientId, list] of byClient) {
					list.sort((a, b) => a.dateCreate.getTime() - b.dateCreate.getTime());
					resultMap.set(clientId, list[0].sourceId);
				}
				return clientIds.map(clientId => resultMap.get(clientId) ?? null);
			},
		);
	}

	/**
	 * Получение DataLoader для самого раннего account по dateCreate
	 *
	 * @returns DataLoader для загрузки самого раннего account по dateCreate для каждого client
	 */
	accountFirstDateCreate() {
		return this.accountFirstDateLoader;
	}

	/**
	 * source_id из первой по dateCreate регистрации (аккаунта), где source_id заполнен
	 */
	firstAccountSourceId() {
		return this.firstAccountSourceIdLoader;
	}
}
