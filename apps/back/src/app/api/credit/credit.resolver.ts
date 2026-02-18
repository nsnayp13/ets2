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

/** Парсит дату из БД в Date для GraphQL DateTime (scalar ожидает объект Date, не строку). */
function toDate(v: unknown): Date | null {
	if (v === null || v === undefined) return null;
	if (v instanceof Date) return Number.isNaN(v.getTime()) ? null : v;
	if (typeof v === 'string') {
		const s = v.trim();
		if (!s) return null;
		const iso = s.includes('T') ? s : s.includes(' ') ? s.replace(' ', 'T') + (s.includes('.') ? '' : '.000') + 'Z' : s + 'T00:00:00.000Z';
		const d = new Date(iso);
		return Number.isNaN(d.getTime()) ? null : d;
	}
	return null;
}

function toSettlementRow(row: Record<string, unknown>): SettlementRowOutput {
	const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));
	return {
		company_name: row.company_name as string | null,
		dog_name: row.dog_name as string | null,
		doc: row.doc as string | null,
		period: toDate(row.period),
		debt_payment_term: num(row.debt_payment_term),
		due_date: toDate(row.due_date),
		balance_beg: num(row.balance_beg),
		debit: num(row.debit),
		credit1: num(row.credit1),
		balance_end: num(row.balance_end),
		odz: num(row.odz),
		pdz: num(row.pdz),
		gdz: num(row.gdz),
		days_past_due: num(row.days_past_due),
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
