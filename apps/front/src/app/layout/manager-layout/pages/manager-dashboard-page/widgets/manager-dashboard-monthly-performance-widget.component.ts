import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import type { EChartsOption } from 'echarts';
import { NgxEchartsModule } from 'ngx-echarts';
import { ProgressBarModule } from 'primeng/progressbar';
import { SkeletonModule } from 'primeng/skeleton';

import {
	KpiPlanCorrectionMode,
	type ManagerKpiPlanCorrectionRecommendationsOutput,
	type ManagerSalesPlanSnapshotOutput,
} from '@common/back-gql/graphql';

import { KPI_PLAN_CORRECTION_RECOMMENDATIONS } from '../../../../admin-layout/pages/kpi-new-page/kpi-new-page.query';
import {
	buildManagerDashboardMonthlySalesEChartsOption,
	planCorrectionChartAriaLabel,
} from '../manager-dashboard-monthly-sales-chart.util';
import type { WidgetState } from '../manager-dashboard.models';
import {
	buildManagerDashboardSnapshotFilter,
	buildManagerDashboardSummaryYtdFilter,
	MANAGER_DASHBOARD_MONTHLY_PERFORMANCE_QUERY,
} from '../manager-dashboard-widgets.query';
import { clampPct, formatRub, metricPercent, percentTone, tagSeverity, toneLabel } from '../manager-dashboard.utils';
import { ManagerDashboardWidgetFrameComponent } from './manager-dashboard-widget-frame.component';

type MonthlyPerformanceData = {
	snapshot: ManagerSalesPlanSnapshotOutput | null;
	summary: Array<{ month?: string | null; sum?: number | null; profit?: number | null }>;
	recommendations: ManagerKpiPlanCorrectionRecommendationsOutput | null;
};

@Component({
	selector: 'ets-manager-dashboard-monthly-performance-widget',
	standalone: true,
	imports: [CommonModule, NgxEchartsModule, ProgressBarModule, SkeletonModule, ManagerDashboardWidgetFrameComponent],
	templateUrl: './manager-dashboard-monthly-performance-widget.component.html',
	styleUrl: './manager-dashboard-monthly-performance-widget.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ManagerDashboardMonthlyPerformanceWidgetComponent {
	private readonly apollo = inject(Apollo);
	private requestId = 0;

	readonly userId = input.required<number>();
	readonly canShowAbsoluteSums = input(false);
	readonly refreshToken = input(0);

	readonly state = signal<WidgetState<MonthlyPerformanceData>>({
		loading: true,
		error: null,
		data: null,
	});

	readonly metric = computed(() => this.state().data?.snapshot?.kpiMetrics?.salesMonthly ?? null);
	readonly completionPercent = computed(() =>
		clampPct(metricPercent(this.metric()?.planAmount, this.metric()?.factAmount) ?? 0),
	);
	readonly forecastPercent = computed(() => {
		const metric = this.metric();
		if (metric?.forecastPercent != null && Number.isFinite(Number(metric.forecastPercent))) {
			return Number(metric.forecastPercent);
		}
		return metricPercent(metric?.planAmount, metric?.forecastFact);
	});
	readonly monthTone = computed(() => percentTone(this.forecastPercent()));
	readonly narrative = computed(() => ({
		plan: this.canShowAbsoluteSums() ? formatRub(this.metric()?.planAmount) : '—',
		fact: this.canShowAbsoluteSums() ? formatRub(this.metric()?.factAmount) : '—',
		forecast: this.canShowAbsoluteSums() ? formatRub(this.metric()?.forecastFact) : '—',
		forecastLabel:
			this.forecastPercent() == null ? 'Нет прогноза' : `${Math.round(this.forecastPercent() ?? 0)}% прогноз`,
	}));
	readonly chartOptions = computed((): EChartsOption | null => {
		if (!this.canShowAbsoluteSums()) return null;
		const recommendations = this.state().data?.recommendations;
		const snapshot = this.state().data?.snapshot ?? null;
		if (!recommendations?.rows?.length) return null;
		return buildManagerDashboardMonthlySalesEChartsOption(recommendations, snapshot, value => formatRub(value));
	});
	readonly chartAriaLabel = computed(() => {
		const recommendations = this.state().data?.recommendations;
		if (!recommendations?.rows?.length) return 'Нет данных по продажам за месяц';
		return planCorrectionChartAriaLabel(recommendations, value => formatRub(value));
	});

	constructor() {
		effect(onCleanup => {
			const userId = this.userId();
			const canShowAbsoluteSums = this.canShowAbsoluteSums();
			this.refreshToken();
			const requestId = ++this.requestId;
			let recommendationsSub: { unsubscribe(): void } | null = null;
			this.state.set({ loading: true, error: null, data: null });
			const monthlySub = this.apollo
				.query<{
					managerSalesPlanSnapshots: ManagerSalesPlanSnapshotOutput[];
					summary: Array<{ month?: string | null; sum?: number | null; profit?: number | null }>;
				}>({
					query: MANAGER_DASHBOARD_MONTHLY_PERFORMANCE_QUERY,
					variables: {
						snapshotFilter: buildManagerDashboardSnapshotFilter(userId),
						summaryYtdFilter: buildManagerDashboardSummaryYtdFilter(userId),
					},
					fetchPolicy: 'network-only',
				})
				.subscribe({
					next: response => {
						const snapshot = response.data?.managerSalesPlanSnapshots?.[0] ?? null;
						const summary = response.data?.summary ?? [];
						const year = this.resolveReportYear(summary);
						const sectionId = snapshot?.manager?.section?.id ?? snapshot?.manager?.sectionId ?? null;

						if (!canShowAbsoluteSums || sectionId == null) {
							if (requestId !== this.requestId) return;
							this.state.set({
								loading: false,
								error: null,
								data: { snapshot, summary, recommendations: null },
							});
							return;
						}

						recommendationsSub = this.apollo
							.query<{
								managerKpiPlanCorrectionRecommendations: ManagerKpiPlanCorrectionRecommendationsOutput | null;
							}>({
								query: KPI_PLAN_CORRECTION_RECOMMENDATIONS,
								variables: {
									filter: null,
									input: {
										year,
										mode: KpiPlanCorrectionMode.Employee,
										userId,
										sectionId,
									},
								},
								fetchPolicy: 'network-only',
							})
							.subscribe({
								next: recommendationsResponse => {
									if (requestId !== this.requestId) return;
									this.state.set({
										loading: false,
										error: null,
										data: {
											snapshot,
											summary,
											recommendations:
												recommendationsResponse.data?.managerKpiPlanCorrectionRecommendations ?? null,
										},
									});
								},
								error: (error: { message?: string }) => {
									if (requestId !== this.requestId) return;
									this.state.set({
										loading: false,
										error: error.message ?? 'Failed to load sales trajectory.',
										data: null,
									});
								},
							});
					},
					error: (error: { message?: string }) => {
						if (requestId !== this.requestId) return;
						this.state.set({
							loading: false,
							error: error.message ?? 'Failed to load monthly performance.',
							data: null,
						});
					},
				});
			onCleanup(() => {
				monthlySub.unsubscribe();
				recommendationsSub?.unsubscribe();
			});
		});
	}

	private resolveReportYear(summary: Array<{ month?: string | null }>): number {
		const firstMonth = summary.find(row => row.month?.trim())?.month ?? '';
		const parsed = Number.parseInt(firstMonth.slice(0, 4), 10);
		return Number.isFinite(parsed) && parsed > 2000 ? parsed : new Date().getFullYear();
	}

	protected readonly Math = Math;
	protected readonly tagSeverity = tagSeverity;
	protected readonly toneLabel = toneLabel;
}
