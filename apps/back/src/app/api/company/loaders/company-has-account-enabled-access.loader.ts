import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { EntityManager } from '@mikro-orm/postgresql';
import { AccountRepository } from '@ets/service';

@Injectable({ scope: Scope.REQUEST })
export class CompanyHasAccountEnabledAccessDataLoader {
	private hasAccountEnabledAccessLoader: DataLoader<number, boolean>;

	constructor(
		private em: EntityManager,
		private accountRepository: AccountRepository,
	) {
		this.hasAccountEnabledAccessLoader = new DataLoader<number, boolean>(
			async (companyIds: readonly number[]) => {
				if (!companyIds.length) return [];

				const accounts = await this.accountRepository.filter({
					companyIds: [...companyIds],
				});

				if (accounts.length > 0) {
					await this.em.populate(accounts, [
						'clientAccount',
						'clientAccount.client',
						'clientAccount.client.company',
					]);
				}

				const companiesWithActiveAccounts = new Set<number>();
				for (const account of accounts) {
					if (account.active && account.clientAccount?.client?.company?.id) {
						companiesWithActiveAccounts.add(account.clientAccount.client.company.id);
					}
				}

				return companyIds.map(companyId => companiesWithActiveAccounts.has(companyId));
			},
		);
	}

	hasAccountEnabledAccess() {
		return this.hasAccountEnabledAccessLoader;
	}
}
