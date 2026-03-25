import { Query, Resolver, Args } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';
import { AccountSearch } from './model/account-search.output';
import { AccountDetail } from './model/account-detail.output';
import { EntityManager } from '@mikro-orm/postgresql';
import { AccountEntity } from '@ets/service';
import { CompanyHasLoyaltyDataLoader } from '../company/loaders/company-has-loyalty.loader';

@Resolver()
@UseGuards(AuthGuard)
export class LegacyAccountResolver {
	constructor(
		private readonly em: EntityManager,
		private readonly companyHasLoyaltyDataLoader: CompanyHasLoyaltyDataLoader,
	) {}

	@Query(() => [AccountSearch])
	async accountSearch(@Args('query') query: string): Promise<AccountSearch[]> {
		const accounts = await this.em.getRepository(AccountEntity).find(
			{ $or: [{ email: { $like: `${query}%` } }] },
			{
				populate: ['clientAccount.client.company'],
			},
		);

		return accounts.map(account => ({
			id: account.id,
			active: account.active ?? false,
			email: account.email,
			clientName: account?.client?.company?.name ?? '',
		}));
	}

	@Query(() => AccountDetail)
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
		const company = account.client?.company;
		const companyId = typeof company === 'object' ? company?.id : undefined;
		const loyaltyEnabled =
			companyId != null
				? await this.companyHasLoyaltyDataLoader.etsLoyaltyProgramEnabled().load(companyId)
				: false;

		return {
			complexEnabled: account.complexEnabled ?? false,
			email: account.email,
			id: account.id,
			active: account.active ?? false,
			minOrderSum: account.minOrderSum ?? 0,
			apiEnabled: account.apiEnabled,
			clientName: account.client?.company?.name ?? '',
			loyaltyEnabled,
		};
	}
}
