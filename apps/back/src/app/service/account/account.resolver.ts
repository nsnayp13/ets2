import { Args, Context, Query, Resolver } from '@nestjs/graphql';
import { CreateRequestContext } from '@mikro-orm/core';
import { EntityManager } from '@mikro-orm/postgresql';
import { AuthGuard } from '../../guards/auth.guard';
import { NotFoundException, UseGuards } from '@nestjs/common';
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
	async accountSearch(
		@Context() ctx: { req: { user: { email: string; id: number } } },
		@Args('query') query: string,
	): Promise<AccountSearch[]> {
		const account = await this.em.getRepository(AccountEntity).findOne(ctx.req.user.id);
		if (!account) {
			throw new NotFoundException(`Account with id ${ctx.req.user.id} not found`);
		}

		//const accounts = await this.accountService.search(query);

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
	async accountDetail(
		@Context() ctx: { req: { user: { email: string; id: number } } },
		@Args('id') id: number,
	): Promise<AccountDetail> {
		const account = await this.em.getRepository(AccountEntity).findOne(ctx.req.user.id);
		if (!account) {
			throw new NotFoundException(`Account with id ${ctx.req.user.id} not found`);
		}
		const accountRes = await this.em
			.getRepository(AccountEntity)
			.findOne({ id }, { populate: ['clientAccount.client.company'] });

		return {
			complexEnabled: accountRes.complexEnabled ?? false,
			email: accountRes.email,
			id: accountRes.id,
			active: accountRes.active,
			minOrderSum: accountRes.minOrderSum ?? 0,
			apiEnabled: accountRes.apiEnabled,
			clientName: accountRes.clientAccount.client?.company?.name ?? '',
		};
	}
}
