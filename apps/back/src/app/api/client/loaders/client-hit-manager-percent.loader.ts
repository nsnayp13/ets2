import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { EntityManager } from '@mikro-orm/postgresql';

/** Окно в днях; уменьшение (например 60 или 30) ускоряет запрос за счёт меньшего объёма данных. */
const LAST_DAYS = 30;

/**
 * Client Hit Manager Percent DataLoader — процент пробоев (hit с text) по клиенту, совершённых менеджером (manager_id not null) за последние LAST_DAYS дней.
 *
 * Ускорение запроса:
 * - Убран лишний JOIN с cstmr.customer (hit.customer_id = ca.account_id напрямую).
 * - Индекс в БД ускорит сильно: CREATE INDEX ON hstry.hit (dc) WHERE text IS NOT NULL;
 *   или по аккаунтам: (customer_id, dc) WHERE text IS NOT NULL;
 * - Уменьшение LAST_DAYS (например до 60/30) сокращает объём сканирования.
 *
 * @description Считает по всем hit аккаунтов клиента за последние LAST_DAYS дней (только text IS NOT NULL):
 * - without_manager: manager_id IS NULL;
 * - with_manager: manager_id IS NOT NULL.
 * Возвращает для каждого клиента долю в процентах (0–100) или null, если пробоев с text нет.
 */
@Injectable({ scope: Scope.REQUEST })
export class ClientHitManagerPercentDataLoader {
	private loader: DataLoader<number, number | null>;

	constructor(private readonly em: EntityManager) {
		this.loader = new DataLoader<number, number | null>(
			async (clientIds: readonly number[]) => {
				if (!clientIds.length) return [];

				const now = new Date();
				const periodEnd = new Date(now);
				periodEnd.setHours(23, 59, 59, 999);
				const periodStart = new Date(now);
				periodStart.setDate(periodStart.getDate() - LAST_DAYS);
				periodStart.setHours(0, 0, 0, 0);

				const clientIdsArray = [...new Set(clientIds)];

				const result = await this.em.getConnection().execute<
					{ client_id: number; without_manager: string; with_manager: string }[]
				>(
					`
					SELECT
						ca.company_department_id AS client_id,
						COUNT(*) FILTER (WHERE h.manager_id IS NULL)::text AS without_manager,
						COUNT(*) FILTER (WHERE h.manager_id IS NOT NULL)::text AS with_manager
					FROM hstry.hit h
					INNER JOIN cstmr.company_department_account ca ON ca.account_id = h.customer_id
					WHERE h.dc >= ? AND h.dc <= ?
						AND h.text IS NOT NULL
						AND ca.company_department_id IN (${clientIdsArray.map(() => '?').join(',')})
					GROUP BY ca.company_department_id
					`,
					[periodStart, periodEnd, ...clientIdsArray],
				);

				const percentByClient = new Map<number, number | null>();
				for (const row of result) {
					const withoutManager = Number(row.without_manager);
					const withManager = Number(row.with_manager);
					const total = withoutManager + withManager;
					const percent = total > 0 ? Math.round((withManager / total) * 100 * 100) / 100 : null;
					percentByClient.set(Number(row.client_id), percent);
				}

				return clientIds.map(id => percentByClient.get(id) ?? null);
			},
		);
	}

	hitManagerPercent() {
		return this.loader;
	}
}
