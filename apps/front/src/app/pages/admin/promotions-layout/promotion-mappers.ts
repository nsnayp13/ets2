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
};
