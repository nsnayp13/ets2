import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { AccountRepository } from '@ets/service';
import { EntityManager } from '@mikro-orm/postgresql';

/**
 * Client Has Account Enabled DataLoader - DataLoader для проверки наличия активных аккаунтов у клиентов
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
 * - Проверяет наличие хотя бы одного активного аккаунта для каждого клиента
 */
@Injectable({ scope: Scope.REQUEST })
export class ClientHasAccountEnabledDataLoader {
	private hasAccountEnabledLoader: DataLoader<number, boolean>;

	constructor(
		private em: EntityManager,
		private accountRepository: AccountRepository,
	) {
		// Загрузка информации о наличии активных аккаунтов для каждого client
		this.hasAccountEnabledLoader = new DataLoader<number, boolean>(
			async (clientIds: readonly number[]) => {
				if (!clientIds.length) return [];

				// Используем Repository для получения активных аккаунтов с фильтром по clientIds
				const accounts = await this.accountRepository.filter({
					clientIds: [...clientIds],
					active: true, // Только активные аккаунты
				});

				// Популируем связи для получения clientId
				if (accounts.length > 0) {
					await this.em.populate(accounts, ['clientAccount', 'clientAccount.client']);
				}

				// Создаем Set с clientId, у которых есть активные аккаунты
				const clientsWithActiveAccounts = new Set<number>();
				for (const account of accounts) {
					const clientId = account.clientAccount?.client?.id;
					if (clientId) {
						clientsWithActiveAccounts.add(clientId);
					}
				}

				// Возвращаем результаты в том же порядке, что и входные ключи
				return clientIds.map(clientId => clientsWithActiveAccounts.has(clientId));
			},
		);
	}

	/**
	 * Получение DataLoader для проверки наличия активных аккаунтов
	 *
	 * @returns DataLoader для проверки наличия активных аккаунтов для каждого client
	 */
	hasAccountEnabled() {
		return this.hasAccountEnabledLoader;
	}
}
