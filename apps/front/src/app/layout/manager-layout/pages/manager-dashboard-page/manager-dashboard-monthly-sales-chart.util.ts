import type { EChartsOption } from 'echarts';

import type {
	ManagerKpiPlanCorrectionMonthRowOutput,
	ManagerKpiPlanCorrectionRecommendationsOutput,
	ManagerSalesPlanSnapshotOutput,
} from '@common/back-gql/graphql';

/** Как в KPI New: прогноз для отображения. */
function kpiForecastDisplayable(f: number | null | undefined): f is number {
	return f != null && Number.isFinite(Number(f)) && Number(f) >= 0;
}

function formatFactToPlanPercentLabel(fact: number, plan: number): string {
	const raw = (fact / plan) * 100;
	const rounded = Math.round(raw * 10) / 10;
	const s = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
	return `${s}%`;
}

function formatPlanCorrectionChartMonthShort(monthKey: string): string {
	const d = new Date(`${monthKey}-01T12:00:00`);
	if (Number.isNaN(d.getTime())) {
		return monthKey.length >= 7 ? monthKey.slice(5, 7) : monthKey;
	}
	return d.toLocaleDateString('ru-RU', { month: 'short' });
}

function formatChartAxisRub(n: number): string {
	if (!Number.isFinite(n) || n <= 0) {
		return '0';
	}
	if (n >= 1_000_000) {
		const m = n / 1_000_000;
		const s = Number.isInteger(m) ? String(m) : m.toFixed(1).replace('.', ',');
		return `${s} млн`;
	}
	if (n >= 1000) {
		return `${Math.round(n / 1000)} тыс`;
	}
	return String(Math.round(n));
}

/** Как KPI New: ниже плана — warn, выполнен/выше — good. */
const FACT_BAR_BELOW_PLAN = '#e30613';
const FACT_BAR_MEETS_PLAN = '#279b52';
/** Две линии плана — разный оттенок, чтобы легенда и серии совпадали. */
const PLAN_APPROVED_LINE = '#334155';
const PLAN_RECOMMENDED_LINE = '#64748b';

function drawerFactBarColorForPlan(plan: number, fact: number): string {
	const p = Number(plan);
	const f = Number(fact);
	if (!Number.isFinite(p) || p <= 0) {
		return '#cbd5e1';
	}
	if (!Number.isFinite(f)) {
		return '#cbd5e1';
	}
	return f >= p ? FACT_BAR_MEETS_PLAN : FACT_BAR_BELOW_PLAN;
}

/** Градиент в легенде: столбцы «факта» окрашиваются по выполнению плана, не единым цветом. */
const FACT_SALES_LEGEND_COLOR = {
	type: 'linear' as const,
	x: 0,
	y: 0,
	x2: 1,
	y2: 0,
	colorStops: [
		{ offset: 0, color: FACT_BAR_BELOW_PLAN },
		{ offset: 1, color: FACT_BAR_MEETS_PLAN },
	],
};

function snapshotSalesMonthlyForecastAmount(snapshot: ManagerSalesPlanSnapshotOutput | null): number | null {
	if (!snapshot) {
		return null;
	}
	const m = snapshot.kpiMetrics?.salesMonthly;
	const plan = m?.planAmount ?? snapshot.kpiBase?.salesMonthlyPlanAmount;
	const forecast = m?.forecastFact ?? snapshot.kpiBase?.salesForecastAmount;
	if (plan == null || Number(plan) <= 0 || !kpiForecastDisplayable(forecast)) {
		return null;
	}
	return Number(forecast);
}

function drawerCurrentMonthBarForecastFillColor(snapshot: ManagerSalesPlanSnapshotOutput | null): string {
	const plan = snapshot?.kpiMetrics?.salesMonthly?.planAmount ?? snapshot?.kpiBase?.salesMonthlyPlanAmount;
	const forecast =
		snapshot?.kpiMetrics?.salesMonthly?.forecastFact ?? snapshot?.kpiBase?.salesForecastAmount;
	if (plan == null || Number(plan) <= 0 || !kpiForecastDisplayable(forecast)) {
		return '#cbd5e1';
	}
	return (Number(forecast) / Number(plan)) * 100 > 100 ? FACT_BAR_MEETS_PLAN : FACT_BAR_BELOW_PLAN;
}

/**
 * Те же опции ECharts, что у графика «План и факт продаж по месяцам» в drawer KPI New (сотрудник).
 */
export function buildManagerDashboardMonthlySalesEChartsOption(
	pc: ManagerKpiPlanCorrectionRecommendationsOutput,
	snapshot: ManagerSalesPlanSnapshotOutput | null,
	formatRubLine: (n: number) => string,
): EChartsOption | null {
	const rows = pc.rows;
	if (!rows?.length) {
		return null;
	}
	const sorted = [...rows].sort((a, b) => a.monthIndex0 - b.monthIndex0);
	const categories = sorted.map(r => formatPlanCorrectionChartMonthShort(r.monthKey));
	const planLineData: Array<number | null> = sorted.map(r => {
		const p = Math.round(r.approvedMonthlyPlan ?? 0);
		return p > 0 ? p : null;
	});
	const hasApprovedPlanAnyMonth = planLineData.some(v => v != null);
	const curIdx = pc.currentMonthIndex0;
	const hasFuturePlanMonths = sorted.some(r => !r.isFixed);
	const recommendedLineData: Array<number | null> = hasFuturePlanMonths
		? sorted.map(r => {
				if (!r.isFixed) {
					return Math.round(r.recommendedMonthlyPlan ?? 0);
				}
				if (curIdx >= 0 && curIdx < 12 && r.monthIndex0 === curIdx) {
					return Math.round(r.recommendedMonthlyPlan ?? 0);
				}
				return null;
			})
		: [];
	const hasRecommendedPlanLine = hasFuturePlanMonths && recommendedLineData.some(v => v != null);

	const factBarData = sorted.map(r => {
		const fact = r.factSales ?? 0;
		const isCurrentReportMonth = curIdx >= 0 && curIdx < 12 && r.monthIndex0 === curIdx;
		let color: string;
		if (isCurrentReportMonth) {
			color = drawerCurrentMonthBarForecastFillColor(snapshot);
		} else {
			color = drawerFactBarColorForPlan(Number(r.approvedMonthlyPlan ?? 0), Number(r.factSales ?? 0));
		}
		return {
			value: Math.round(fact),
			itemStyle: { color },
		};
	});

	const rub = (v: number) => formatRubLine(v);

	const drawerCurrentMonthForecastAmount = (): number | null => snapshotSalesMonthlyForecastAmount(snapshot);

	const tooltipFormatter = (params: unknown): string => {
		const arr = Array.isArray(params) ? params : [params];
		if (arr.length === 0) {
			return '';
		}
		const lead = arr[0] as {
			dataIndex?: number;
			axisValueLabel?: string;
			axisValue?: string;
		};
		const idx = lead.dataIndex ?? 0;
		const row = sorted[idx];
		const head = String(lead.axisValueLabel ?? lead.axisValue ?? '');
		if (row == null) {
			return `<div style="font-size:12px;line-height:1.45">${head}</div>`;
		}
		const plan = Math.round(row.approvedMonthlyPlan ?? 0);
		const fact = Math.round(row.factSales ?? 0);
		const rec = Math.round(row.recommendedMonthlyPlan ?? 0);
		const daily = Math.round(row.recommendedDailyPlan ?? 0);
		const wd =
			row.workDaysInMonth != null && Number.isFinite(Number(row.workDaysInMonth))
				? Math.round(Number(row.workDaysInMonth))
				: null;
		const isCurrentReportMonth = curIdx >= 0 && curIdx < 12 && row.monthIndex0 === curIdx;
		const forecastAmount = isCurrentReportMonth ? drawerCurrentMonthForecastAmount() : null;
		const lines =
			row.isFixed === true
				? [
						`Утверждённый план: ${plan > 0 ? rub(plan) : '—'}`,
						`Факт продаж: ${rub(fact)}`,
						`Выполнение плана: ${plan > 0 ? formatFactToPlanPercentLabel(fact, plan) : '—'}`,
						`Рабочих дней в месяце: ${wd != null ? String(wd) : '—'}`,
						...(forecastAmount != null
							? [
									`Прогноз выполнения плана (сумма): ${rub(forecastAmount)}`,
									`Прогноз выполнения плана (%): ${
										plan > 0 ? formatFactToPlanPercentLabel(forecastAmount, plan) : '—'
									}`,
								]
							: []),
					]
				: [
						`Рекомендованный план: ${rub(rec)}`,
						`Рабочих дней в месяце: ${wd != null ? String(wd) : '—'}`,
						`Рекомендованный дневной план: ${rub(daily)}`,
					];
		return `<div style="font-size:12px;line-height:1.45">${head}<br/>${lines.join('<br/>')}</div>`;
	};

	const series: EChartsOption['series'] = [
		{
			name: 'Факт продаж',
			type: 'bar',
			barMaxWidth: 22,
			data: factBarData,
			z: 1,
			emphasis: { focus: 'series' },
		},
	];
	const legendData: Array<
		| string
		| {
				name: string;
				itemStyle?: { color: typeof FACT_SALES_LEGEND_COLOR };
		  }
	> = [{ name: 'Факт продаж', itemStyle: { color: FACT_SALES_LEGEND_COLOR } }];
	if (hasApprovedPlanAnyMonth) {
		legendData.push('Утверждённый план');
		series.push({
			name: 'Утверждённый план',
			type: 'line',
			smooth: true,
			connectNulls: false,
			symbol: 'circle',
			symbolSize: 7,
			lineStyle: { width: 2, color: PLAN_APPROVED_LINE, type: 'solid' },
			itemStyle: { color: PLAN_APPROVED_LINE },
			data: planLineData,
			z: 4,
			emphasis: { focus: 'series' },
		});
	}
	if (hasRecommendedPlanLine) {
		legendData.push('Рекомендованный план');
		series.push({
			name: 'Рекомендованный план',
			type: 'line',
			smooth: true,
			connectNulls: false,
			symbol: 'circle',
			symbolSize: 7,
			lineStyle: { width: 2, color: PLAN_RECOMMENDED_LINE, type: 'dashed' },
			itemStyle: { color: PLAN_RECOMMENDED_LINE },
			data: recommendedLineData,
			z: 3,
			emphasis: { focus: 'series' },
		});
	}

	const legendRows = Math.ceil(legendData.length / 2);
	const gridTop = 28 + Math.min(legendRows, 3) * 16;

	return {
		animationDurationUpdate: 280,
		tooltip: {
			trigger: 'axis',
			axisPointer: { type: 'cross', crossStyle: { color: '#64748b' } },
			formatter: tooltipFormatter,
		},
		legend: {
			data: legendData,
			top: 0,
			textStyle: { fontSize: 11, color: '#475569' },
		},
		grid: { left: 52, right: 14, top: gridTop, bottom: 28 },
		xAxis: {
			type: 'category',
			data: categories,
			axisLabel: { fontSize: 10, color: '#64748b', interval: 0, rotate: 0 },
			axisPointer: { type: 'shadow' },
		},
		yAxis: {
			type: 'value',
			axisLabel: {
				fontSize: 10,
				color: '#64748b',
				formatter: (v: number) => formatChartAxisRub(v),
			},
			splitLine: { lineStyle: { color: '#e2e8f0' } },
		},
		series,
	};
}

export function planCorrectionChartAriaLabel(
	pc: ManagerKpiPlanCorrectionRecommendationsOutput,
	formatRubLine: (n: number) => string,
): string {
	const sorted = [...pc.rows].sort((a, b) => a.monthIndex0 - b.monthIndex0);
	const monthLabel = (monthKey: string): string => {
		const d = new Date(`${monthKey}-01T12:00:00`);
		if (Number.isNaN(d.getTime())) {
			return monthKey.length >= 7 ? monthKey.slice(0, 7) : monthKey;
		}
		return d.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' });
	};
	return sorted
		.map((r: ManagerKpiPlanCorrectionMonthRowOutput) => {
			const m = monthLabel(r.monthKey);
			const fact = `${formatRubLine(Number(r.factSales ?? 0))}`;
			if (r.isFixed === true) {
				const plan = `${formatRubLine(Number(r.approvedMonthlyPlan ?? 0))}`;
				return `${m}: факт ${fact}, утверждённый план ${plan}`;
			}
			const rec = `${formatRubLine(Number(r.recommendedMonthlyPlan ?? 0))}`;
			const daily = `${formatRubLine(Number(r.recommendedDailyPlan ?? 0))}`;
			const wd =
				r.workDaysInMonth != null && Number.isFinite(Number(r.workDaysInMonth))
					? String(Math.round(Number(r.workDaysInMonth)))
					: '—';
			return `${m}: факт ${fact}, рекоменд. план ${rec}, раб. дней ${wd}, рекоменд. дневной ${daily}`;
		})
		.join('; ');
}
