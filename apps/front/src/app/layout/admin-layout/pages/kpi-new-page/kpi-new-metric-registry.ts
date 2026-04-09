/**
 * Единая конфигурация показателей KPI New: ранжирование, подписи, тип полосы.
 * Добавляя метрику здесь, подключаем поля в {@link KPI_NEW_TEAM_REPORT} (`kpi-new-page.query.ts`) и {@link pickKpiTriple}.
 */
export type KpiNewMetricId = 'salesMonthly' | 'stmSalesMonthly';

export type KpiNewTriple = {
	plan: number | null;
	fact: number | null;
	forecast: number | null;
};

export type KpiNewMetricDefinition = {
	readonly id: KpiNewMetricId;
	/** Подпись в выпадающем списке «Ранжирование». */
	readonly label: string;
	/** Короткая подпись метрики (подписи в UI, aria). */
	readonly shortBarLabel: string;
	/** Верхняя строка справа: второй блок «Прогноз: …%». */
	readonly showForecastInCompanyHeader: boolean;
	/** Двухсегментная полоса (факт/прогноз); иначе одна доля факт/план. */
	readonly useSplitProgressBar: boolean;
	/** Первая строка всплывашки годового блока (карточка компании / шапка секции). */
	readonly yearlyPopoverTitle: string;
	/** Имя метрики в aria годовой полосы прогресса. */
	readonly yearlyBarAriaMetricName: string;
	/** Заголовок колонки «годовой» в drawer рядом с месячным блоком. */
	readonly drawerYearlyRankTitle: string;
	/** Подпись строки «выполнение годового …» над процентами в шапке. */
	readonly yearlyExecutionRowLabel: string;
};

export const KPI_NEW_METRICS: readonly KpiNewMetricDefinition[] = [
	{
		id: 'salesMonthly',
		label: 'План продаж',
		shortBarLabel: 'План продаж',
		showForecastInCompanyHeader: true,
		useSplitProgressBar: true,
		yearlyPopoverTitle: 'Годовой план продаж',
		yearlyBarAriaMetricName: 'Годовой план продаж',
		drawerYearlyRankTitle: 'План продаж · годовой',
		yearlyExecutionRowLabel: 'Выполнение годового плана',
	},
	{
		// Wirksam: kpiBase.stmSalesMonthlyPlanAmount / stmSalesMonthlyFactAmount
		id: 'stmSalesMonthly',
		label: 'ТМ Вирксам',
		shortBarLabel: 'Вирксам',
		showForecastInCompanyHeader: true,
		useSplitProgressBar: true,
		yearlyPopoverTitle: 'Годовой план ТМ Вирксам',
		yearlyBarAriaMetricName: 'Годовой план ТМ Вирксам',
		drawerYearlyRankTitle: 'ТМ Вирксам · годовой',
		yearlyExecutionRowLabel: 'Выполнение годового плана (ТМ Вирксам)',
	},
] as const;

export const KPI_NEW_METRIC_BY_ID: Record<KpiNewMetricId, KpiNewMetricDefinition> = {
	salesMonthly: KPI_NEW_METRICS[0],
	stmSalesMonthly: KPI_NEW_METRICS[1],
};

/** Сырые поля kpiBase страницы (фрагмент запроса). */
export type KpiNewKpiBaseFragment = {
	salesMonthlyPlanAmount?: number | null;
	salesMonthlyFactAmount?: number | null;
	salesForecastAmount?: number | null;
	stmSalesMonthlyPlanAmount?: number | null;
	stmSalesMonthlyFactAmount?: number | null;
	stmSalesForecastAmount?: number | null;
	/** Для плитки ПДЗ (свод по команде): Σ ПДЗ / Σ денежного плана ПДЗ (план продаж×5%). */
	receivablesCurrentAmount?: number | null;
	markupMonthlyFactAmount?: number | null;
};

export function pickKpiTriple(
	kb: KpiNewKpiBaseFragment | null | undefined,
	metricId: KpiNewMetricId,
): KpiNewTriple {
	if (!kb) {
		return { plan: null, fact: null, forecast: null };
	}
	if (metricId === 'salesMonthly') {
		return {
			plan: kb.salesMonthlyPlanAmount ?? null,
			fact: kb.salesMonthlyFactAmount ?? null,
			forecast: kb.salesForecastAmount ?? null,
		};
	}
	return {
		plan: kb.stmSalesMonthlyPlanAmount ?? null,
		fact: kb.stmSalesMonthlyFactAmount ?? null,
		forecast: kb.stmSalesForecastAmount ?? null,
	};
}

export function emptyMetricRecord(): Record<KpiNewMetricId, KpiNewTriple> {
	return {
		salesMonthly: { plan: null, fact: null, forecast: null },
		stmSalesMonthly: { plan: null, fact: null, forecast: null },
	};
}
