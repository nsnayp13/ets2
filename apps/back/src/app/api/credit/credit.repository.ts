import { Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';

export interface SettlementRowRaw {
	company_name?: string | null;
	dog_name?: string | null;
	doc?: string | null;
	period?: Date | string | null;
	balance_beg?: number | string | null;
	balance_end?: number | string | null;
	credit_total?: number | string | null;
	debit?: number | string | null;
	debt_payment_term?: number | string | null;
	credit1?: number | string | null;
	due_date?: Date | string | null;
	days_past_due?: number | string | null;
	odz?: number | string | null;
	pdz?: number | string | null;
	gdz?: number | string | null;
	debit_accum?: number | string | null;
	credit_accum?: number | string | null;
	business_trans?: string | null;
}

/**
 * Репозиторий взаиморасчётов. Повторяет логику siteapi CreditRepository::getCompanyOperations.
 * Использует view cstmr.accounts_receivable_view (должна существовать в БД).
 */
@Injectable()
export class CreditRepository {
	constructor(private readonly em: EntityManager) {}

	async getCompanyOperations(companyId: number): Promise<{
		credits: SettlementRowRaw[];
		settlements: SettlementRowRaw[];
	}> {
		const conn = this.em.getConnection();
		const sql = `
			SELECT r.title as company_name, ar.period, ar.dog_name, ar.dog_gen, ar.business_trans,
				ar.balance_beg, ar.balance_end, ar.credit_total, ar.doc, ar.debit,
				ar.debt_payment_term, ar.credit as credit1, ar.due_date, ar.days_past_due,
				ar.odz, ar.pdz, ar.gdz, ar.debit_accum, ar.credit_accum
			FROM cstmr.accounts_receivable_view ar
			LEFT JOIN cstmr.requisite r ON r.code_1c = ar.contractor_code
			LEFT JOIN cstmr.company c ON c.id = r.company_id
			WHERE c.id = ?
			ORDER BY ar.period DESC
		`;
		const raw = await conn.execute(sql, [companyId]);
		const res = (Array.isArray(raw) ? raw : (raw as { rows?: SettlementRowRaw[] })?.rows ?? []) as SettlementRowRaw[];

		const credits: SettlementRowRaw[] = [];
		for (let k = 0; k < res.length; k++) {
			const v = res[k];
			if (v?.business_trans === 'Реализация товаров') {
				credits.push({ ...res[k] });
			}
		}
		return { credits, settlements: res };
	}
}
