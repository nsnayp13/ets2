import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { EntityManager } from '@mikro-orm/postgresql';
import { AccountRepository } from '@ets/service';

@Injectable({ scope: Scope.REQUEST })
export class ClientHasAccountEnabledApiDataLoader {
	private hasAccountEnabledApiLoader: DataLoader<number, boolean>;

	constructor(
		private em: EntityManager,
		private accountRepository: AccountRepository,
	) {
		this.hasAccountEnabledApiLoader = new DataLoader<number, boolean>(
			async (clientIds: readonly number[]) => {
				if (!clientIds.length) return [];

				const accounts = await this.accountRepository.filter({
					clientIds: [...clientIds],
					active: true,
				});

				if (accounts.length > 0) {
					await this.em.populate(accounts, ['clientAccount', 'clientAccount.client']);
				}

				const clientsWithApiEnabled = new Set<number>();
				for (const account of accounts) {
					if (account.apiEnabled && account.clientAccount?.client?.id) {
						clientsWithApiEnabled.add(account.clientAccount.client.id);
					}
				}

				return clientIds.map(clientId => clientsWithApiEnabled.has(clientId));
			},
		);
	}

	hasAccountEnabledApi() {
		return this.hasAccountEnabledApiLoader;
	}
}
