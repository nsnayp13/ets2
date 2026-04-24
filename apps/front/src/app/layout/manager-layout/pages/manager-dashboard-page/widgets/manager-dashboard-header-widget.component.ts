import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { AvatarModule } from 'primeng/avatar';
import { ButtonModule } from 'primeng/button';
import { SkeletonModule } from 'primeng/skeleton';
import { TagModule } from 'primeng/tag';

import type { UserOutput } from '@common/back-gql/graphql';

import type { ManagerDashboardHeaderQueryData, PortfolioFocus, Tone, WidgetState } from '../manager-dashboard.models';
import {
	buildManagerDashboardSnapshotFilter,
	MANAGER_DASHBOARD_HEADER_QUERY,
} from '../manager-dashboard-widgets.query';
import { monthStatusFromMetric, PORTFOLIO_FILTER_LABELS, tagSeverity, toneLabel, userDisplayName, userInitial, userPhotoUrl } from '../manager-dashboard.utils';

@Component({
	selector: 'ets-manager-dashboard-header-widget',
	standalone: true,
	imports: [CommonModule, AvatarModule, ButtonModule, SkeletonModule, TagModule],
	templateUrl: './manager-dashboard-header-widget.component.html',
	styleUrl: './manager-dashboard-header-widget.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ManagerDashboardHeaderWidgetComponent {
	private readonly apollo = inject(Apollo);
	private requestId = 0;

	readonly userId = input.required<number>();
	readonly refreshToken = input(0);
	readonly canShowAbsoluteSums = input(false);
	readonly portfolioFocus = input<PortfolioFocus>('urgent');

	readonly refresh = output<void>();
	readonly portfolioFocusChange = output<PortfolioFocus>();
	readonly focusOptions: PortfolioFocus[] = ['urgent', 'monitor', 'all'];

	readonly state = signal<WidgetState<ManagerDashboardHeaderQueryData>>({
		loading: true,
		error: null,
		data: null,
	});

	readonly user = computed((): UserOutput | null => {
		const snapshotUser = this.state().data?.managerSalesPlanSnapshots?.[0]?.manager ?? null;
		return snapshotUser ?? this.state().data?.user ?? null;
	});

	readonly monthStatus = computed(() => {
		const metric = this.state().data?.managerSalesPlanSnapshots?.[0]?.kpiMetrics?.salesMonthly ?? null;
		return monthStatusFromMetric(metric);
	});

	constructor() {
		effect(onCleanup => {
			const userId = this.userId();
			this.refreshToken();
			const requestId = ++this.requestId;
			this.state.set({ loading: true, error: null, data: null });
			const sub = this.apollo
				.query<ManagerDashboardHeaderQueryData>({
					query: MANAGER_DASHBOARD_HEADER_QUERY,
					variables: {
						userId,
						snapshotFilter: buildManagerDashboardSnapshotFilter(userId),
					},
					fetchPolicy: 'network-only',
				})
				.subscribe({
					next: response => {
						if (requestId !== this.requestId) return;
						this.state.set({
							loading: false,
							error: null,
							data: response.data ?? null,
						});
					},
					error: (error: { message?: string }) => {
						if (requestId !== this.requestId) return;
						this.state.set({
							loading: false,
							error: error.message ?? 'Failed to load manager profile.',
							data: null,
						});
					},
				});
			onCleanup(() => sub.unsubscribe());
		});
	}

	protected readonly userDisplayName = userDisplayName;
	protected readonly userInitial = userInitial;
	protected readonly userPhotoUrl = userPhotoUrl;
	protected readonly toneLabel = toneLabel;
	protected readonly tagSeverity = tagSeverity;
	protected readonly portfolioFilterLabels = PORTFOLIO_FILTER_LABELS;

	setPortfolioFocus(focus: PortfolioFocus): void {
		this.portfolioFocusChange.emit(focus);
	}
}
