import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { AccountEntity, AccountRepository, AccountFilterInterface } from '@ets/service';
import { EntityManager } from '@mikro-orm/postgresql';
import { AccountFilterInputClientCtx } from '../model/account-filter.input';

// Тип для составного ключа DataLoader
type AccountsByClientKey = {
	clientId: number;
	filter?: AccountFilterInputClientCtx | null;
};

/**
 * Account DataLoader - DataLoader для батчинга запросов аккаунтов
 *
 * @description DataLoader для оптимизации запросов к базе данных через батчинг.
 * Вместо N отдельных запросов для каждого аккаунта, группирует их в один запрос.
 * Используется в ResolveField методах резолверов для эффективного разрешения связей.
 *
 * Принципы работы:
 * - Собирает несколько запросов в один батч
 * - Выполняет один SQL запрос вместо N запросов
 * - Возвращает результаты в том же порядке, что и запросы
 * - Используется для разрешения связей в GraphQL через ResolveField
 * - Поддерживает составные ключи с фильтрами
 */
@Injectable({ scope: Scope.REQUEST })
export class AccountDataLoader {
	private accountLoader: DataLoader<number, AccountEntity | null>;
	private accountsByClientLoader: DataLoader<AccountsByClientKey, AccountEntity[]>;

	constructor(
		private em: EntityManager,
		private accountRepository: AccountRepository,
	) {
		// Загрузка одного аккаунта по ID
		this.accountLoader = new DataLoader<number, AccountEntity | null>(
			async (accountIds: readonly number[]) => {
				const accounts = await this.em.find(AccountEntity, {
					id: { $in: [...accountIds] },
				});

				const accountMap = new Map(accounts.map(account => [account.id, account]));

				return accountIds.map(id => accountMap.get(id) || null);
			},
		);

		// Загрузка массива аккаунтов по clientId с фильтром
		this.accountsByClientLoader = new DataLoader<AccountsByClientKey, AccountEntity[]>(
			async (keys: readonly AccountsByClientKey[]) => {
				const clientIds = keys.map(key => key.clientId);
				const filter = keys[0]?.filter;
				const serviceFilter: AccountFilterInterface = {
					...filter,
					clientIds: [...clientIds],
				};

				const accounts = await this.accountRepository.filter(serviceFilter);

				// Популируем связи если есть аккаунты
				if (accounts && accounts.length > 0) {
					await this.em.populate(accounts, ['clientAccount', 'clientAccount.client']);
				}

				// Группируем аккаунты по clientId
				const accountsByClientMap = new Map<number, AccountEntity[]>();
				for (const account of accounts) {
					// Получаем clientId из связи clientAccount
					const clientId = account.clientAccount?.client?.id;
					if (clientId) {
						if (!accountsByClientMap.has(clientId)) {
							accountsByClientMap.set(clientId, []);
						}
						accountsByClientMap.get(clientId).push(account);
					}
				}

				// Возвращаем результаты в том же порядке, что и входные ключи
				return keys.map(key => accountsByClientMap.get(key.clientId) || []);
			},
		);
	}

	/**
	 * Получение DataLoader для аккаунтов
	 *
	 * @returns DataLoader для загрузки аккаунтов по ID
	 */
	account() {
		return this.accountLoader;
	}

	accountsByClient() {
		return this.accountsByClientLoader;
	}

	/**
	 * Вызывать из мутации переноса аккаунта (регистрации) к другому клиенту.
	 *
	 * Зачем: DataLoader кэширует ответы в рамках одного HTTP/GraphQL-запроса. После смены `client`
	 * у аккаунта списки `accounts` у старого и нового клиента и сам объект аккаунта должны
	 * перечитаться из БД, а не отдаться из устаревшего кэша.
	 *
	 * `accountsByClient`: ключ составной (`clientId` + опциональный `filter`), поэтому точечный
	 * `clear({ clientId })` не снимает все варианты кэша — используем `clearAll()` по этому лоадеру.
	 *
	 * `account`: сбрасываем кэш загрузки одного аккаунта по `accountId`, если он уже запрашивался.
	 */
	invalidateAfterAccountMove(accountId: number): void {
		this.accountsByClientLoader.clearAll();
		this.accountLoader.clear(accountId);
	}
}
