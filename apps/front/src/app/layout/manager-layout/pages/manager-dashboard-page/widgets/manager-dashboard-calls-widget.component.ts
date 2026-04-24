import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { SkeletonModule } from 'primeng/skeleton';

import type { CallsPeriod, ManagerDashboardCallsQueryData, WidgetState } from '../manager-dashboard.models';
import { MANAGER_DASHBOARD_CALLS_QUERY } from '../manager-dashboard-widgets.query';
import {
	callCounterpartyLabel,
	CALLS_PERIOD_LABELS,
	CALLS_PERIODS,
	formatDateShortTime,
	formatDurationSec,
	formatTime,
	getCallsPeriodBounds,
	sortCalls,
	summarizeCalls,
} from '../manager-dashboard.utils';
import { ManagerDashboardWidgetFrameComponent } from './manager-dashboard-widget-frame.component';

@Component({
	selector: 'ets-manager-dashboard-calls-widget',
	standalone: true,
	imports: [CommonModule, SkeletonModule, ManagerDashboardWidgetFrameComponent],
	templateUrl: './manager-dashboard-calls-widget.component.html',
	styleUrl: './manager-dashboard-calls-widget.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ManagerDashboardCallsWidgetComponent {
	private readonly apollo = inject(Apollo);
	private requestId = 0;

	readonly userId = input.required<number>();
	readonly refreshToken = input(0);

	readonly period = signal<CallsPeriod>('today');
	readonly state = signal<WidgetState<ManagerDashboardCallsQueryData>>({
		loading: true,
		error: null,
		data: null,
	});

	readonly rows = computed(() => sortCalls(this.state().data?.calls ?? []));
	readonly summary = computed(() => summarizeCalls(this.rows()));

	constructor() {
		effect(onCleanup => {
			const userId = this.userId();
			const period = this.period();
			this.refreshToken();
			const { startIso, endIso } = getCallsPeriodBounds(period);
			const requestId = ++this.requestId;
			this.state.set({ loading: true, error: null, data: null });
			const sub = this.apollo
				.query<ManagerDashboardCallsQueryData>({
					query: MANAGER_DASHBOARD_CALLS_QUERY,
					variables: {
						filter: { userIds: [userId], period: [startIso, endIso], limit: 500 },
					},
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
							error: error.message ?? 'Failed to load calls.',
							data: null,
						});
					},
				});
			onCleanup(() => sub.unsubscribe());
		});
	}

	protected readonly periods = CALLS_PERIODS;
	protected readonly labels = CALLS_PERIOD_LABELS;
	protected readonly callCounterpartyLabel = callCounterpartyLabel;
	protected readonly formatDurationSec = formatDurationSec;
	protected readonly formatDateShortTime = formatDateShortTime;
	protected readonly formatTime = formatTime;
}
