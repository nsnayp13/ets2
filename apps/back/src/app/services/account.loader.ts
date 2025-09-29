import { Injectable } from '@nestjs/common';
import DataLoader from 'dataloader';
import { EntityManager } from '@mikro-orm/postgresql';
import { AccountEntity } from '@ets/service';
import { AccountBase } from '../api/accounts/model/account-base.model';

@Injectable()
export class AccountLoader {
	private readonly loader: DataLoader<number, AccountBase[]>;

	constructor(private readonly em: EntityManager) {
		this.loader = new DataLoader<number, AccountBase[]>(async clientIds => {
			// Загружаем связки ClientAccountEntity с аккаунтами
			const Accounts = await this.em.find(
				AccountEntity,
				{ clientAccount: { client: { id: { $in: clientIds } } } },
				{ populate: ['clientAccount.client'] },
			);

			// Собираем ID аккаунтов
			//const accountIds = Accounts.map(Account => Account.id);

			// Загружаем аккаунты отдельным запросом
			// const accounts = await this.em.find(
			// 	AccountEntity,
			// 	{ id: { $in: accountIds } },
			// 	{ fields: ['id', 'email', 'active'] },
			// );

			// Создаем карту аккаунтов по ID
			//const accountMap = new Map(Accounts.map(acc => [acc.id, acc]));

			// Собираем результат по клиентам
			const resultMap = new Map<number, AccountBase[]>();
			clientIds.forEach(id => resultMap.set(id, []));

			for (const account of Accounts) {
				//const account = accountMap.get(Account.clientAccount.account.id);
				if (account) {
					resultMap.get(account.clientAccount.client.id)?.push({
						id: account.id,
						email: account.email,
						active: account.active,
					});
				}
			}

			return clientIds.map(id => resultMap.get(id) || []);
		});
	}

	load(clientId: number) {
		return this.loader.load(clientId);
	}

	loadMany(clientIds: number[]) {
		return this.loader.loadMany(clientIds);
	}
}
