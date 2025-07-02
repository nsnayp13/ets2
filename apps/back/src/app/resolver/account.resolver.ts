import { Args, Query, Resolver } from '@nestjs/graphql';
import { CreateRequestContext } from '@mikro-orm/core';
import { EntityManager } from '@mikro-orm/postgresql';

import { UseGuards } from '@nestjs/common';
import { AccountEntity, AccountSearch, AccountDetail } from '@ets/service';
import { AuthGuard } from '../guards/auth.guard';

@Resolver()
@UseGuards(AuthGuard)
export class AccountResolver {
	constructor(private readonly em: EntityManager) {}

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
