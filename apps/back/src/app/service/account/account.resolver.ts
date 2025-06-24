import { Args, Query, Resolver } from '@nestjs/graphql';
import { CreateRequestContext } from '@mikro-orm/core';
import { EntityManager } from '@mikro-orm/postgresql';
import { AuthGuard } from '../../guards/auth.guard';
import { UseGuards } from '@nestjs/common';
import { AccountEntity } from '../account/account.entity';
import { AccountService } from './account.service';
import { AccountSearch } from './account-search.model';
import { AccountDetail } from './account-detail.model';

@Resolver()
@UseGuards(AuthGuard)
export class AccountResolver {
	constructor(
		private readonly em: EntityManager,
		private accountService: AccountService,
	) {}

	@Query(() => [AccountSearch])
	@CreateRequestContext()
	async accountSearch(@Args('query') query: string): Promise<AccountSearch[]> {
		const accounts = await this.em
			.getRepository(AccountEntity)
			.find(
				{ $or: [{ email: { $like: `${query}%` } }] },
				{ populate: ['clientAccount.client.company'] },
			);

		return accounts.map(account => ({
			id: account.id,
			active: account.active ?? false,
			email: account.email,
			clientName: account?.clientAccount?.client?.company?.name ?? '',
		}));
	}

	@Query(() => AccountDetail)
	@CreateRequestContext()
	async accountDetail(@Args('id') id: number): Promise<AccountDetail> {
		const account = await this.em.getRepository(AccountEntity).findOne(
			{
				id,
			},
			{
				populate: [
					'clientAccount.client.company',
					'clientAccount.client.department',
					'clientAccount.client.responsible',
				],
			},
		);
		if (!account) {
			throw new Error('Account not found');
		}
		return {
			complexEnabled: account.complexEnabled ?? false,
			email: account.email,
			id: account.id,
			active: account.active ?? false,
			minOrderSum: account.minOrderSum ?? 0,
			apiEnabled: account.apiEnabled,
			clientName: account.clientAccount?.client?.company?.name ?? '',
		};
	}
}
