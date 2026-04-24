import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { ProgressBarModule } from 'primeng/progressbar';
import { SkeletonModule } from 'primeng/skeleton';
import { TagModule } from 'primeng/tag';

import { KpiAnimatedMetricValueComponent } from '../../../../admin-layout/pages/kpi-new-page/kpi-animated-metric-value.component';

import type { ManagerDashboardKpiQueryData, WidgetState } from '../manager-dashboard.models';
import {
	buildManagerDashboardSnapshotFilter,
	MANAGER_DASHBOARD_KPI_STRIP_QUERY,
} from '../manager-dashboard-widgets.query';
import { buildKpiCards, tagSeverity, toneLabel } from '../manager-dashboard.utils';

@Component({
	selector: 'ets-manager-dashboard-kpi-strip-widget',
	standalone: true,
	imports: [CommonModule, ProgressBarModule, SkeletonModule, TagModule, KpiAnimatedMetricValueComponent],
	templateUrl: './manager-dashboard-kpi-strip-widget.component.html',
	styleUrl: './manager-dashboard-kpi-strip-widget.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ManagerDashboardKpiStripWidgetComponent {
	private readonly apollo = inject(Apollo);
	private requestId = 0;

	readonly userId = input.required<number>();
	readonly canShowAbsoluteSums = input(false);
	readonly refreshToken = input(0);

	readonly state = signal<WidgetState<ManagerDashboardKpiQueryData>>({
		loading: true,
		error: null,
		data: null,
	});

	readonly cards = computed(() => {
		const snapshot = this.state().data?.managerSalesPlanSnapshots?.[0] ?? null;
		return buildKpiCards(snapshot, this.canShowAbsoluteSums());
	});

	constructor() {
		effect(onCleanup => {
			const userId = this.userId();
			this.refreshToken();
			const requestId = ++this.requestId;
			this.state.set({ loading: true, error: null, data: null });
			const sub = this.apollo
				.query<ManagerDashboardKpiQueryData>({
					query: MANAGER_DASHBOARD_KPI_STRIP_QUERY,
					variables: { snapshotFilter: buildManagerDashboardSnapshotFilter(userId) },
					fetchPolicy: 'network-only',
				})
				.subscribe({
					next: response => {
						if (requestId !== this.requestId) return;
						this.state.set({ loading: false, error: null, data: response.data ?? null });
					},
					error: (error: { message?: string }) => {
						if (requestId !== this.requestId) return;
						this.state.set({
							loading: false,
							error: error.message ?? 'Failed to load KPI strip.',
							data: null,
						});
					},
				});
			onCleanup(() => sub.unsubscribe());
		});
	}

	protected readonly tagSeverity = tagSeverity;
	protected readonly toneLabel = toneLabel;
}
