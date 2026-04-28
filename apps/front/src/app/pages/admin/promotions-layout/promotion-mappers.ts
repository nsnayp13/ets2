import type { SaleSummary } from '@common/back-gql/graphql';

/** Маппер: summary → строки для таблицы */
export type PromotionSummaryMapper = (summary: SaleSummary[]) => Record<string, unknown>[];

/** Реестр мапперов. Добавление новой акции с уникальной логикой = новый маппер здесь. */
export const promotionMappers: Record<string, PromotionSummaryMapper> = {
	/** Максимум Сцепления: бонус за каждые 100k; сумма округляется до ближайших 100k (вверх или вниз), порог 100k (ниже порога — 0) */
	wirksamClutchBonus: (summary: SaleSummary[]): Record<string, unknown>[] => {
		const rows = summary.map(s => {
			const sum = s.sum ?? 0;
			// До ближайших 100 000: 100 001 → 100k, 150 000 → 200k
			const full100k = sum < 100_000 ? 0 : Math.round(sum / 100_000);
			const sumWin = full100k >= 1 ? full100k * 2_000 : 0;
			return {
				authorId: s.authorId ?? null,
				authorName: s.author?.shortName ?? '',
				sum,
				sumWin,
			};
		});
		rows.sort((a, b) => (Number(b.sum) > Number(a.sum) ? 1 : -1));
		return rows;
	},

	/** Объемные slowmover (июль 2025): призовой фонд от 3,8 млн, распределение по % */
	wirksamSlowmover: (summary: SaleSummary[]): Record<string, unknown>[] => {
		const total = summary.reduce((acc, s) => acc + (s.sum ?? 0), 0);
		const prizePool = total <= 3_800_000 ? 0 : (total - 3_800_000) * 0.04 + 40_000;

		const rows = summary.map(s => {
			const sum = s.sum ?? 0;
			const percent = total > 0 ? (sum / total) * 100 : 0;
			const sumWin = total > 0 ? prizePool * (percent / 100) : 0;
			return {
				authorId: s.authorId ?? null,
				authorName: s.author?.shortName ?? '',
				percent: Math.round(percent * 100) / 100,
				sumWin: Math.round(sumWin * 100) / 100,
				sum,
			};
		});
		rows.sort((a, b) => (Number(b.sum) > Number(a.sum) ? 1 : -1));
		return rows;
	},

	/** Объемные slowmover (фев 2026): призовой фонд от 5 млн (60 т.р.), превышение × 4% */
	wirksamSlowmoverFeb2026: (summary: SaleSummary[]): Record<string, unknown>[] => {
		const total = summary.reduce((acc, s) => acc + (s.sum ?? 0), 0);
		const prizePool = total <= 5_000_000 ? 0 : 60_000 + (total - 5_000_000) * 0.04;

		const rows = summary.map(s => {
			const sum = s.sum ?? 0;
			const percent = total > 0 ? (sum / total) * 100 : 0;
			const sumWin = total > 0 ? prizePool * (percent / 100) : 0;
			return {
				authorId: s.authorId ?? null,
				authorName: s.author?.shortName ?? '',
				percent: Math.round(percent * 100) / 100,
				sumWin: Math.round(sumWin * 100) / 100,
				sum,
			};
		});
		rows.sort((a, b) => (Number(b.sum) > Number(a.sum) ? 1 : -1));
		return rows;
	},

	/** Слабо-оборачиваемые (план 6,8 млн): призовой фонд 60 т.р., превышение × 4% */
	wirksamSlowmover68: (summary: SaleSummary[]): Record<string, unknown>[] => {
		const total = summary.reduce((acc, s) => acc + (s.sum ?? 0), 0);
		const prizePool = total <= 6_800_000 ? 0 : 60_000 + (total - 6_800_000) * 0.04;

		const rows = summary.map(s => {
			const sum = s.sum ?? 0;
			const percent = total > 0 ? (sum / total) * 100 : 0;
			const sumWin = total > 0 ? prizePool * (percent / 100) : 0;
			return {
				authorId: s.authorId ?? null,
				authorName: s.author?.shortName ?? '',
				percent: Math.round(percent * 100) / 100,
				sumWin: Math.round(sumWin * 100) / 100,
				sum,
			};
		});
		rows.sort((a, b) => (Number(b.sum) > Number(a.sum) ? 1 : -1));
		return rows;
	},

	/** Слабо-оборачиваемые (план 7,1 млн): призовой фонд 60 т.р., превышение × 4% */
	wirksamSlowmover71: (summary: SaleSummary[]): Record<string, unknown>[] => {
		const total = summary.reduce((acc, s) => acc + (s.sum ?? 0), 0);
		const prizePool = total <= 7_100_000 ? 0 : 60_000 + (total - 7_100_000) * 0.04;

		const rows = summary.map(s => {
			const sum = s.sum ?? 0;
			const percent = total > 0 ? (sum / total) * 100 : 0;
			const sumWin = total > 0 ? prizePool * (percent / 100) : 0;
			return {
				authorId: s.authorId ?? null,
				authorName: s.author?.shortName ?? '',
				percent: Math.round(percent * 100) / 100,
				sumWin: Math.round(sumWin * 100) / 100,
				sum,
			};
		});
		rows.sort((a, b) => (Number(b.sum) > Number(a.sum) ? 1 : -1));
		return rows;
	},

	/** Максимум Сцепления (июнь): только автор и сумма */
	wirksamClutch: (summary: SaleSummary[]): Record<string, unknown>[] => {
		const rows = summary.map(s => ({
			authorId: s.authorId ?? null,
			authorName: s.author?.shortName ?? '',
			sum: s.sum ?? 0,
		}));
		rows.sort((a, b) => (Number(b.sum) > Number(a.sum) ? 1 : -1));
		return rows;
	},

	/**
	 * Сцепление для новых клиентов: groupBy [AUTHOR, CLIENT].
	 * Порог: 5 новых клиентов и 300 тыс. ₽. Сначала участники, прошедшие порог, затем остальные по сумме.
	 * clientList — для колонки clientLinks: ссылка на компанию + сумма по компании.
	 */
	wirksamClutchNewClients: (summary: SaleSummary[]): Record<string, unknown>[] => {
		const MIN_CLIENTS = 5;
		const MIN_SUM = 300_000;

		const byAuthor = new Map<
			number,
			{
				authorName: string;
				clientCount: number;
				sum: number;
				clientList: Map<number, { companyName: string; sum: number }>;
			}
		>();
		for (const s of summary) {
			const aid = s.authorId ?? 0;
			const sum = s.sum ?? 0;
			if (aid === 0) continue;
			const companyId = s.client?.company?.id;
			const companyName = s.client?.company?.name?.trim() ?? '';
			const existing = byAuthor.get(aid);
			if (existing) {
				existing.clientCount += 1;
				existing.sum += sum;
				if (companyId != null) {
					const cur = existing.clientList.get(companyId);
					if (cur) cur.sum += sum;
					else existing.clientList.set(companyId, { companyName: companyName || `Компания ${companyId}`, sum });
				}
			} else {
				byAuthor.set(aid, {
					authorName: s.author?.shortName ?? '',
					clientCount: 1,
					sum,
					clientList: new Map(
						companyId != null
							? [[companyId, { companyName: companyName || `Компания ${companyId}`, sum }]]
							: [],
					),
				});
			}
		}
		const rows = Array.from(byAuthor.values()).map(r => ({
			authorName: r.authorName,
			clientCount: r.clientCount,
			sum: r.sum,
			passedThreshold: r.clientCount >= MIN_CLIENTS && r.sum >= MIN_SUM,
			clientList: [...r.clientList.entries()]
				.sort((a, b) => a[1].companyName.localeCompare(b[1].companyName))
				.map(([companyId, { companyName, sum: companySum }]) => ({
					companyId,
					companyName,
					sum: companySum,
				})),
		}));
		// Сначала прошедшие порог (5 клиентов и 300k), затем остальные; внутри группы — по сумме убывание
		rows.sort((a, b) => {
			const passedA = (Number(a.clientCount) >= MIN_CLIENTS && Number(a.sum) >= MIN_SUM) ? 1 : 0;
			const passedB = (Number(b.clientCount) >= MIN_CLIENTS && Number(b.sum) >= MIN_SUM) ? 1 : 0;
			if (passedB !== passedA) return passedB - passedA;
			return Number(b.sum) > Number(a.sum) ? 1 : -1;
		});
		return rows;
	},

	/**
	 * Сцепление для новых клиентов 2.0 (апрель 2026): те же groupBy [AUTHOR, CLIENT], что и v1.
	 * Порог: 3 новых клиента и 100 тыс. ₽. Бонус: за каждые 50 тыс. ₽ выручки — 2 500 ₽ (только при прохождении порога).
	 */
	wirksamClutchNewClients2: (summary: SaleSummary[]): Record<string, unknown>[] => {
		const MIN_CLIENTS = 3;
		const MIN_SUM = 100_000;
		const STEP_SUM = 50_000;
		const BONUS_PER_STEP = 2_500;

		const byAuthor = new Map<
			number,
			{
				authorName: string;
				clientCount: number;
				sum: number;
				clientList: Map<number, { companyName: string; sum: number }>;
			}
		>();
		for (const s of summary) {
			const aid = s.authorId ?? 0;
			const sum = s.sum ?? 0;
			if (aid === 0) continue;
			const companyId = s.client?.company?.id;
			const companyName = s.client?.company?.name?.trim() ?? '';
			const existing = byAuthor.get(aid);
			if (existing) {
				existing.clientCount += 1;
				existing.sum += sum;
				if (companyId != null) {
					const cur = existing.clientList.get(companyId);
					if (cur) cur.sum += sum;
					else existing.clientList.set(companyId, { companyName: companyName || `Компания ${companyId}`, sum });
				}
			} else {
				byAuthor.set(aid, {
					authorName: s.author?.shortName ?? '',
					clientCount: 1,
					sum,
					clientList: new Map(
						companyId != null
							? [[companyId, { companyName: companyName || `Компания ${companyId}`, sum }]]
							: [],
					),
				});
			}
		}
		const rows = Array.from(byAuthor.values()).map(r => {
			const passed = r.clientCount >= MIN_CLIENTS && r.sum >= MIN_SUM;
			const sumWin = passed ? Math.floor(r.sum / STEP_SUM) * BONUS_PER_STEP : 0;
			return {
				authorName: r.authorName,
				clientCount: r.clientCount,
				sum: r.sum,
				sumWin,
				passedThreshold: passed,
				clientList: [...r.clientList.entries()]
					.sort((a, b) => a[1].companyName.localeCompare(b[1].companyName))
					.map(([companyId, { companyName, sum: companySum }]) => ({
						companyId,
						companyName,
						sum: companySum,
					})),
			};
		});
		rows.sort((a, b) => {
			const passedA = Number(a.clientCount) >= MIN_CLIENTS && Number(a.sum) >= MIN_SUM ? 1 : 0;
			const passedB = Number(b.clientCount) >= MIN_CLIENTS && Number(b.sum) >= MIN_SUM ? 1 : 0;
			if (passedB !== passedA) return passedB - passedA;
			return Number(b.sum) > Number(a.sum) ? 1 : -1;
		});
		return rows;
	},

	/** Универсальный: по клиентам, без доп. логики */
	clientSummary: (summary: SaleSummary[]): Record<string, unknown>[] => {
		return summary.map(s => ({
			clientId: s.clientId ?? null,
			clientName: s.client?.company?.name ?? '',
			authorName: s.author?.shortName ?? null,
			sum: s.sum ?? 0,
			margin: s.margin ?? 0,
			profit: s.profit ?? 0,
			costsum: s.costsum ?? 0,
			month: s.month ?? null,
		}));
	},

	/**
	 * Клиент категории А (март–май 2026).
	 * Ожидает summary с groupBy [CLIENT, MONTH] за декабрь–май: помесячная реализация.
	 * Предыдущий квартал (дек 2025 – фев 2026): сумма за период строго меньше 500 тыс. ₽ (новые клиенты — 0 за период).
	 * В зачёт: в хотя бы одном из мар–май сумма месяца ≥ 500 тыс. ₽ и сумма за предыдущий квартал < 500 тыс. ₽.
	 * В колонке «Сумма» — общая реализация за март–май.
	 */
	clientCategoryA: (summary: SaleSummary[]): Record<string, unknown>[] => {
		const THRESHOLD = 500_000;
		type ClientAgg = {
			prevSum: number;
			mar: number;
			apr: number;
			may: number;
			client?: {
				company?: { id?: number; name?: string };
				responsible?: { id?: number; shortName?: string; headUser?: { id?: number; shortName?: string } };
			};
		};
		const byClient = new Map<number, ClientAgg>();

		for (const s of summary) {
			const clientId = s.clientId ?? 0;
			const monthStr = typeof s.month === 'string' ? s.month : '';
			const sum = Number(s.sum) || 0;
			let row = byClient.get(clientId);
			if (!row) {
				row = {
					prevSum: 0,
					mar: 0,
					apr: 0,
					may: 0,
					client: (s as { client?: ClientAgg['client'] }).client,
				};
				byClient.set(clientId, row);
			}
			// Парсим месяц по YYYY-MM (UTC), чтобы не зависеть от часового пояса
			const y = monthStr.length >= 7 ? parseInt(monthStr.slice(0, 4), 10) : 0;
			const m = monthStr.length >= 7 ? parseInt(monthStr.slice(5, 7), 10) - 1 : -1; // 1-12 → 0-11
			if (y === 2025 && m === 11) row.prevSum += sum; // Dec 2025
			else if (y === 2026 && m >= 0 && m <= 1) row.prevSum += sum; // Jan, Feb 2026
			else if (y === 2026 && m === 2) row.mar += sum;
			else if (y === 2026 && m === 3) row.apr += sum;
			else if (y === 2026 && m === 4) row.may += sum;
		}

		// Группируем по руководителю ОП (headUser), а не по ответственному менеджеру (responsible) — в таблице колонка «Руководитель».
		// clientList — по clientId (одна строка = один клиент в зачёте), чтобы совпадало с clientCount.
		const byResponsible = new Map<
			number,
			{
				responsibleName: string;
				clientCount: number;
				clientList: Map<number, { companyName: string; sum: number; companyId?: number }>;
				sum: number;
			}
		>();
		for (const [clientId, row] of byClient) {
			const qualifiesMonth =
				row.mar >= THRESHOLD || row.apr >= THRESHOLD || row.may >= THRESHOLD;
			if (!qualifiesMonth || row.prevSum >= THRESHOLD || !clientId) continue;
			const totalThreeMonths = row.mar + row.apr + row.may;
			const resp = row.client?.responsible;
			const headId = resp?.headUser?.id;
			const groupKey = headId != null ? headId : (resp?.id ?? 0);
			const name = resp?.headUser?.shortName ?? resp?.shortName ?? '';
			const rawCompanyId = row.client?.company?.id;
			const companyId =
				typeof rawCompanyId === 'number' && Number.isFinite(rawCompanyId) ? rawCompanyId : undefined;
			const companyName = (row.client?.company?.name ?? '').trim();
			const label = companyName || (companyId != null ? `Компания ${companyId}` : `Клиент ${clientId}`);
			const existing = byResponsible.get(groupKey);
			if (existing) {
				existing.clientCount += 1;
				existing.sum += totalThreeMonths;
				existing.clientList.set(clientId, { companyName: label, sum: totalThreeMonths, companyId });
			} else {
				byResponsible.set(groupKey, {
					responsibleName: name,
					clientCount: 1,
					clientList: new Map([[clientId, { companyName: label, sum: totalThreeMonths, companyId }]]),
					sum: totalThreeMonths,
				});
			}
		}

		const rows = Array.from(byResponsible.values()).map(r => ({
			responsibleName: r.responsibleName,
			clientCount: r.clientCount,
			clientList: [...r.clientList.entries()]
				.sort((a, b) => a[1].companyName.localeCompare(b[1].companyName, 'ru'))
				.map(([cid, { companyName, sum: companySum, companyId }]) => ({
					clientId: cid,
					companyId,
					companyName,
					sum: companySum,
				})),
			sum: r.sum,
		}));
		rows.sort((a, b) => (Number(b.sum) > Number(a.sum) ? 1 : -1));
		return rows;
	},
};
