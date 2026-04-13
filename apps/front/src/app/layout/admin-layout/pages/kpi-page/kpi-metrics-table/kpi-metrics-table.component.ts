import { Component, Input, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import type {
	ManagerKpiBaseGql,
	ManagerKpiMetricValuesGql,
	ManagerSalesPlanSnapshotGql,
} from '../models';
import { formatAbcBreakdownForDisplay } from '../abc-breakdown.util';
import { NumberFormatPipe } from '../number-format.pipe';

/**
 * Таблица KPI «план / факт / нормы / ABC» из `managerSalesPlanSnapshots` — тот же размет,
 * что в {@link StatMonitorUserComponent}, вынесен для переиспользования (KPI New и др.).
 */
@Component({
	selector: 'ets-kpi-metrics-table',
	standalone: true,
	imports: [CommonModule, NumberFormatPipe],
	providers: [NumberFormatPipe],
	templateUrl: './kpi-metrics-table.component.html',
	styles: [
		`
			.kpi-metrics-wrap {
				width: 100%;
			}
			.kpi-metrics-table {
				width: 100%;
				border-collapse: collapse;
				font-size: 13px;
				line-height: 1.3;
			}
			.kpi-metrics-table th,
			.kpi-metrics-table td {
				border: 1px solid #ccc;
				padding: 5px 6px;
				vertical-align: middle;
			}
			.kpi-metrics-table th {
				background: #f0f0f0;
				font-weight: 600;
				font-size: 12px;
				text-align: center;
			}
			.kpi-metrics-table td.kpi-m-name {
				text-align: left;
			}
			.kpi-metrics-table td.kpi-m-num {
				text-align: right;
				white-space: nowrap;
			}
			.kpi-metrics-table td.kpi-m-norm-fact {
				font-weight: 700;
			}
			.kpi-metrics-table td.kpi-m-abc {
				text-align: left;
				font-size: 11px;
				white-space: pre;
				overflow-wrap: normal;
				word-break: normal;
			}
			.kpi-group-header td {
				background: #fafafa;
				padding-top: 8px;
				padding-bottom: 4px;
			}
			.kpi-group-title {
				font-weight: 600;
				text-decoration: underline;
			}
			.kpi-norm--ok {
				background: #c8e6c9;
			}
			.kpi-norm--bad {
				background: #ffe0b2;
			}
			.kpi-base-facts-table {
				width: 100%;
				max-width: 720px;
				border-collapse: collapse;
				font-size: 12px;
				line-height: 1.35;
			}
			.kpi-base-facts-table td {
				border: 1px solid #ddd;
				padding: 4px 8px;
				vertical-align: top;
			}
			.kpi-base-facts-table td.kpi-base-facts-label {
				color: #444;
				width: 62%;
			}
			.kpi-base-facts-table td.kpi-base-facts-value {
				text-align: left;
				word-break: break-word;
				font-variant-numeric: tabular-nums;
				white-space: pre-line;
			}
			.kpi-metrics-table-empty {
				margin: 0;
				padding: 12px 0;
				font-size: 14px;
				color: #767676;
			}
		`,
	],
})
export class KpiMetricsTableComponent {
	private readonly numberFormat = inject(NumberFormatPipe);

	@Input() snapshot: ManagerSalesPlanSnapshotGql | null = null;

	kpiAbcDisplay(s: string | null | undefined): string {
		return formatAbcBreakdownForDisplay(s);
	}

	kpiNormCellClass(r: ManagerKpiMetricValuesGql): string {
		const m = r.normMet;
		if (m === true) {
			return 'kpi-norm--ok';
		}
		if (m === false) {
			return 'kpi-norm--bad';
		}
		return '';
	}

	kpiNormFactDisplay(r: ManagerKpiMetricValuesGql): string {
		const p = r.normFactPercent;
		if (p == null) {
			return '—';
		}
		return `${p}%`;
	}

	/** Есть осмысленный прогноз с бэка (`forecastFact`). */
	private kpiHasBackendForecast(row: ManagerKpiMetricValuesGql): boolean {
		const forecastFact = row.forecastFact;
		return forecastFact != null && Number.isFinite(Number(forecastFact));
	}

	/**
	 * «Прогноз факт»: с бэка `forecastFact`; иначе — как «Факт» (`factAmount`), если прогноз не считался на бэке.
	 */
	kpiForecastFactDisplay(_metricId: string | undefined, row: ManagerKpiMetricValuesGql): string {
		if (this.kpiHasBackendForecast(row)) {
			return this.numberFormat.transform(row.forecastFact);
		}
		const fact = row.factAmount;
		if (fact == null || !Number.isFinite(Number(fact))) {
			return '—';
		}
		return this.numberFormat.transform(fact);
	}

	/**
	 * «Прогноз %»: с бэка `forecastPercent`; иначе — как колонка «норма/факт» (`normFactPercent`).
	 */
	kpiForecastPercentDisplay(
		_metricId: string | undefined,
		row: ManagerKpiMetricValuesGql,
	): string {
		if (this.kpiHasBackendForecast(row)) {
			const forecastPercent = row.forecastPercent;
			if (forecastPercent == null || !Number.isFinite(Number(forecastPercent))) {
				return '—';
			}
			return `${forecastPercent}%`;
		}
		return this.kpiNormFactDisplay(row);
	}

	/**
	 * Подсветка «Прогноз %»: при прогнозе с бэка — `forecastPercent` vs `normPlanPercent`; иначе как «норма/факт».
	 */
	kpiForecastPercentCellClass(
		_metricId: string | undefined,
		row: ManagerKpiMetricValuesGql,
	): string {
		if (this.kpiHasBackendForecast(row)) {
			const fp = row.forecastPercent;
			if (fp == null || !Number.isFinite(Number(fp))) {
				return '';
			}
			const threshold = row.normPlanPercent;
			if (threshold == null || !Number.isFinite(Number(threshold))) {
				return '';
			}
			return fp >= threshold ? 'kpi-norm--ok' : 'kpi-norm--bad';
		}
		return this.kpiNormCellClass(row);
	}

	kpiBasePlainRows(b: ManagerKpiBaseGql | null | undefined): { label: string; value: string }[] {
		if (!b) {
			return [];
		}
		const money = (v: number | null | undefined) =>
			v == null || !Number.isFinite(Number(v)) ? '—' : this.numberFormat.transform(v);
		const int = (v: number) => this.numberFormat.transform(Math.round(v));

		return [
			{ label: 'Факт продаж (месяц), ₽', value: money(b.salesMonthlyFactAmount) },
			{ label: 'Факт продаж (сегодня), ₽', value: money(b.salesFactTodayAmount) },
			{ label: 'Прогноз продаж (конец месяца), ₽', value: money(b.salesForecastAmount) },
			{ label: 'Факт по наценке (месяц), ₽', value: money(b.markupMonthlyFactAmount) },
			{ label: 'Факт продаж СТМ (месяц), ₽', value: money(b.stmSalesMonthlyFactAmount) },
			{
				label: 'Прогноз продаж СТМ (конец месяца), ₽',
				value: money(b.stmSalesForecastAmount),
			},
			{ label: 'ПДЗ текущая, ₽', value: money(b.receivablesCurrentAmount) },
			{ label: 'ПДЗ на 1-е число месяца, ₽', value: money(b.receivablesMonthStartAmount) },
			{ label: 'Клиентов в портфеле, шт.', value: int(b.managedClientCount) },
			{ label: 'Сумма потенциала портфеля, ₽', value: money(b.managedPotentialSum) },
			{
				label: 'Клиенты с потенциалом (для шкалы), шт.',
				value: int(b.kpiClientsWithPotentialCount),
			},
			{
				label: 'Клиенты с утверждённым планом на месяц, шт.',
				value: int(b.kpiClientsWithPlanCount),
			},
			{ label: 'Клиенты с заказами в месяце, шт.', value: int(b.kpiClientsWithOrderCount) },
			{
				label: 'Портфель по классам ABC (клиенты)',
				value: formatAbcBreakdownForDisplay(b.managedPortfolioClientsAbcBreakdown) || '—',
			},
			{ label: 'Факт встреч YTD, шт.', value: int(b.meetingsYearToDateFactCount) },
			{
				label: 'Встречи YTD по ABC',
				value: formatAbcBreakdownForDisplay(b.meetingsYearToDateFactAbcBreakdown) || '—',
			},
			{
				label: 'Факт встреч (текущий месяц), шт.',
				value: int(b.meetingsCurrentMonthAbcFactCount),
			},
			{
				label: 'Встречи (текущий месяц) по ABC',
				value: formatAbcBreakdownForDisplay(b.meetingsCurrentMonthAbcFactAbcBreakdown) || '—',
			},
			{
				label: 'Звонки по текущей КБ: факт (клиентов)',
				value: int(b.callsCurrentBaseFactCount),
			},
			{
				label: 'Звонки новым клиентам: план (шт.)',
				value:
					b.callsNewClientsPlanCount != null && Number.isFinite(b.callsNewClientsPlanCount)
						? int(b.callsNewClientsPlanCount)
						: '—',
			},
			{
				label: 'Звонки новым клиентам: факт (клиентов)',
				value: int(b.callsNewClientsFactCount),
			},
			{
				label: 'Конверсия КБ A: факт продаж, ₽',
				value: money(b.conversionKbCategoryAFactAmount),
			},
			{
				label: 'Конверсия КБ B: факт продаж, ₽',
				value: money(b.conversionKbCategoryBFactAmount),
			},
			{
				label: 'Клиентов без встреч YTD, шт.',
				value: int(b.portfolioClientsWithoutMeetingsYearToDateCount),
			},
			{
				label: 'Без встреч YTD по ABC',
				value: formatAbcBreakdownForDisplay(b.portfolioClientsWithoutMeetingsAbcBreakdown) || '—',
			},
			{
				label: 'Работающая КБ A: факт (клиентов)',
				value: int(b.workingKbCategoryAFactCount),
			},
			{
				label: 'Работающая КБ B: факт (клиентов)',
				value: int(b.workingKbCategoryBFactCount),
			},
			{ label: '«4 месяца»: факт (клиентов)', value: int(b.fourMonthsPurchaseFactCount) },
			{
				label: 'Соответствие потенциал/продажи: факт, ₽',
				value: money(b.potentialSalesCorrespondenceFactAmount),
			},
			{
				label: 'Заполнение карточек: факт (клиентов)',
				value: int(b.clientInfoFillFactCount),
			},
			{
				label: 'Задачи CRM: создано в месяце, шт.',
				value: int(b.crmTaskHandlingPlanCount),
			},
			{ label: 'Задачи CRM: закрыто в месяце, шт.', value: int(b.crmTaskHandlingFactCount) },
		];
	}
}
