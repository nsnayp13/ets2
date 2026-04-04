import { EntityManager } from '@mikro-orm/postgresql';
import type { ClientEntity } from '@ets/service';

/**
 * Клиент «с установленной связью» для плана KPI «звонки по текущей КБ»: в CRM привязана сделка (Bitrix).
 * См. `docs/sales-plan-indicators-tz.md`, §5.
 */
export function clientHasEstablishedCrmDealForCallsKpi(c: ClientEntity): boolean {
	const dealId = c.bitrix?.dealId;
	return dealId != null && String(dealId).trim() !== '';
}

/**
 * Факт: число уникальных клиентов портфеля менеджера (`company_department.responsible_id = user_id звонка`),
 * по которым за период есть звонок этого же менеджера, привязанный к карточке, `duration >= minDurationSec`,
 * дата попадает в период по `dc` или по `date_create` (как `CallRepository.filter`).
 */
export async function callsCurrentBaseFactCountByUserId(
	em: EntityManager,
	userIds: number[],
	period: [Date, Date],
	minDurationSec: number,
): Promise<Map<number, number>> {
	if (userIds.length === 0) {
		return new Map();
	}
	const [from, to] = period;
	const placeholders = userIds.map(() => '?').join(', ');
	const sql = `
		select c.user_id::int as user_id,
			count(distinct c.company_department_id)::int as cnt
		from cstmr.calls c
		inner join cstmr.company_department cd
			on cd.id = c.company_department_id
			and cd.responsible_id = c.user_id
		where c.user_id in (${placeholders})
			and c.company_department_id is not null
			and c.duration is not null
			and c.duration >= ?
			and (
				(c.dc is not null and c.dc >= ? and c.dc <= ?)
				or (c.date_create is not null and c.date_create >= ? and c.date_create <= ?)
			)
		group by c.user_id`;
	const params = [...userIds, minDurationSec, from, to, from, to];
	const raw = await em.getConnection().execute(sql, params);
	const rows = Array.isArray(raw) ? raw : [];
	const m = new Map<number, number>();
	for (const row of rows as { user_id?: number; cnt?: number | string }[]) {
		const uid = Number(row.user_id);
		const cnt = Number(row.cnt ?? 0);
		if (Number.isFinite(uid)) {
			m.set(uid, Number.isFinite(cnt) ? cnt : 0);
		}
	}
	return m;
}
