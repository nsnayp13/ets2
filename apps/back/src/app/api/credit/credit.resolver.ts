import { Query, Resolver } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { AccountEntity } from '@ets/service';
import { CreditRepository } from './credit.repository';
import { GetCreditOutput } from './model/get-credit.output';
import { SettlementRowOutput } from './model/settlement-row.output';
import { AccountCtx } from '../../decorators/context.decorator';
import { AuthGuard } from '../../guards/auth.guard';
import { Roles } from '../../guards/auth.guard';
import { Role } from '../../enums/role.enum';
import { EntityManager } from '@mikro-orm/postgresql';

function toSettlementRow(row: Record<string, unknown>): SettlementRowOutput {
	const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));
	const date = (v: unknown) => {
		if (v === null || v === undefined) return null;
		if (typeof v === 'string') return v;
		if (v instanceof Date) return v.toISOString();
		return null;
	};
	return {
		company_name: row.company_name as string | null,
		dog_name: row.dog_name as string | null,
		doc: row.doc as string | null,
		period: date(row.period),
		balance_beg: num(row.balance_beg),
		debit: num(row.debit),
		credit1: num(row.credit1),
		balance_end: num(row.balance_end),
	};
}

@Resolver()
@UseGuards(AuthGuard)
@Roles(Role.MANAGER, Role.CLIENT)
export class CreditResolver {
	constructor(
		private readonly creditRepository: CreditRepository,
		private readonly em: EntityManager,
	) {}

	/**
	 * Взаиморасчёты и дебиторская задолженность по компании текущего аккаунта.
	 * Эквивалент siteapi getCredit (CreditRepository::getCompanyOperations).
	 */
	@Query(() => GetCreditOutput)
	async getCredit(@AccountCtx() account: AccountEntity): Promise<GetCreditOutput> {
		const acc = await this.em.findOne(
			AccountEntity,
			{ id: account.id },
			{
				populate: ['clientAccount', 'clientAccount.client', 'clientAccount.client.company'],
			},
		);
		const companyId = acc?.clientAccount?.client?.company?.id;
		if (!companyId) {
			return { credits: [], settlements: [] };
		}

		const { credits, settlements } = await this.creditRepository.getCompanyOperations(companyId);
		return {
			credits: credits.map(toSettlementRow),
			settlements: settlements.map(toSettlementRow),
		};
	}
}
