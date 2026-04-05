import { ManagerKpiMetricValuesOutput } from '../../../../../../../common/back-gql/graphql';
import { mergeStandardKpiMetricRows } from './aggregate-team-kpi-snapshots';

/**
 * Показатели на плитке (без ПДЗ и «План продаж» — они на прогресс-баре).
 * Значения по-прежнему из `kpiMetrics` бэка, логика агрегации команды — как в drawer.
 */
export type KpiNewTileMetricKey =
	| 'markupMonthly'
	| 'stmSalesMonthly'
	| 'potentialVsSales'
	| 'fourMonthPurchasing'
	| 'callsCurrentBase'
	| 'meetingsYearToDate';

export type KpiNewTileMetricRow = Pick<
	ManagerKpiMetricValuesOutput,
	'planAmount' | 'factAmount' | 'normPlanPercent' | 'normFactPercent' | 'normMet'
>;

export type KpiNewKpiMetricsTileBlock = Record<KpiNewTileMetricKey, KpiNewTileMetricRow>;

export type KpiNewTileView = {
	readonly key: KpiNewTileMetricKey;
	/** Текст как в колонке «норма/факт» KPI-таблицы (drawer). */
	readonly percentLabel: string;
	/** Как `kpiNormCellClass`: ok / bad / без подсветки при normMet === null. */
	readonly state: 'ok' | 'bad' | 'neutral';
	readonly tooltip: string;
};

type TileDef = {
	readonly key: KpiNewTileMetricKey;
	readonly tooltipTitle: string;
};

/**
 * Слева направо: сначала фин. результат (₽), затем портфель, затем операционные счётчики (менее «критичны» для margin).
 * Подписи как в KPI-таблице drawer.
 */
export const KPI_NEW_TILE_DEFS: readonly TileDef[] = [
	{ key: 'markupMonthly', tooltipTitle: 'План по наценке (35%)' },
	{ key: 'stmSalesMonthly', tooltipTitle: 'Продажи СТМ (30%)' },
	{ key: 'potentialVsSales', tooltipTitle: 'Соответствие потенциала и продаж (50%)' },
	{
		key: 'fourMonthPurchasing',
		tooltipTitle: 'Клиенты купившие на отрезке 4х месяцев (80%)',
	},
	{
		key: 'callsCurrentBase',
		tooltipTitle: 'Звонки по текущей клиентской базе (98%)',
	},
	{
		key: 'meetingsYearToDate',
		tooltipTitle: 'Выполнение графика встреч год/месяц (5 в месяц)',
	},
] as const;

/** Для кэша плиток достаточно подмножества `kpiMetrics`. */
export type KpiNewSnapshotForTiles = {
	userId: number;
	kpiMetrics?: KpiNewKpiMetricsTileBlock | null;
};

function formatAmountRu(n: number | null | undefined): string {
	if (n == null || !Number.isFinite(Number(n))) {
		return '—';
	}
	return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(Number(n));
}

/** Как `KpiMetricsTableComponent.kpiNormFactDisplay`. */
export function formatKpiNormFactDisplay(
	row: Pick<ManagerKpiMetricValuesOutput, 'normFactPercent'>,
): string {
	const p = row.normFactPercent;
	if (p == null) {
		return '—';
	}
	return `${p}%`;
}

function metricToTile(def: TileDef, row: KpiNewTileMetricRow): KpiNewTileView {
	const percentLabel = formatKpiNormFactDisplay(row);
	let state: KpiNewTileView['state'] = 'neutral';
	if (row.normMet === true) {
		state = 'ok';
	} else if (row.normMet === false) {
		state = 'bad';
	}
	const tooltip = [
		def.tooltipTitle,
		`Норма/факт: ${percentLabel}`,
		`План: ${formatAmountRu(row.planAmount)}`,
		`Факт: ${formatAmountRu(row.factAmount)}`,
	].join('\n');
	return {
		key: def.key,
		percentLabel,
		state,
		tooltip,
	};
}

export function kpiTilesForUserRow(row: KpiNewSnapshotForTiles): KpiNewTileView[] {
	const m = row.kpiMetrics;
	if (!m) {
		return [];
	}
	return KPI_NEW_TILE_DEFS.map(def => metricToTile(def, m[def.key]));
}

export function kpiTilesForTeamRows(rows: KpiNewSnapshotForTiles[]): KpiNewTileView[] {
	if (rows.length === 0) {
		return [];
	}
	const withMetrics = rows.filter(
		(r): r is KpiNewSnapshotForTiles & { kpiMetrics: KpiNewKpiMetricsTileBlock } =>
			r.kpiMetrics != null,
	);
	if (withMetrics.length !== rows.length) {
		return [];
	}
	return KPI_NEW_TILE_DEFS.map(def => {
		const merged = mergeStandardKpiMetricRows(
			withMetrics.map(r => r.kpiMetrics[def.key]),
			false,
		);
		return metricToTile(def, merged);
	});
}
