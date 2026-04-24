import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { SkeletonModule } from 'primeng/skeleton';

import type {
	ManagerDashboardOrderRow,
	ManagerDashboardOrdersQueryData,
	ManagerDashboardPortfolioQueryData,
	WidgetState,
} from '../manager-dashboard.models';
import { MANAGER_DASHBOARD_CLIENTS_QUERY, MANAGER_DASHBOARD_ORDERS_QUERY } from '../manager-dashboard-widgets.query';
import { formatRub, getLocalCalendarDayBoundsIso } from '../manager-dashboard.utils';
import { ManagerDashboardWidgetFrameComponent } from './manager-dashboard-widget-frame.component';

type OrdersFilterMode = 'all' | 'with-comment' | 'large';

@Component({
	selector: 'ets-manager-dashboard-orders-widget',
	standalone: true,
	imports: [CommonModule, SkeletonModule, ManagerDashboardWidgetFrameComponent],
	templateUrl: './manager-dashboard-orders-widget.component.html',
	styleUrl: './manager-dashboard-orders-widget.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ManagerDashboardOrdersWidgetComponent {
	private readonly apollo = inject(Apollo);
	private readonly router = inject(Router);
	private requestId = 0;

	readonly userId = input.required<number>();
	readonly canShowAbsoluteSums = input(false);
	readonly refreshToken = input(0);

	readonly mode = signal<OrdersFilterMode>('all');
	readonly modeOptions: OrdersFilterMode[] = ['all', 'with-comment', 'large'];
	readonly state = signal<WidgetState<ManagerDashboardOrderRow[]>>({
		loading: true,
		error: null,
		data: null,
	});

	readonly rows = computed(() => {
		const rows = this.state().data ?? [];
		if (this.mode() === 'with-comment') return rows.filter(row => !!row.comment?.trim());
		if (this.mode() === 'large') return rows.filter(row => Number(row.sum) >= 50_000);
		return rows;
	});

	readonly totals = computed(() => ({
		count: this.rows().length,
		sum: this.rows().reduce((acc, row) => acc + (Number(row.sum) || 0), 0),
	}));

	constructor() {
		effect(onCleanup => {
			const userId = this.userId();
			this.refreshToken();
			const requestId = ++this.requestId;
			let ordersSub: { unsubscribe(): void } | null = null;
			this.state.set({ loading: true, error: null, data: null });
			const clientsSub = this.apollo
				.query<ManagerDashboardPortfolioQueryData>({
					query: MANAGER_DASHBOARD_CLIENTS_QUERY,
					variables: { filter: { responsibleIds: [userId] } },
					fetchPolicy: 'network-only',
				})
				.subscribe({
					next: clientsResponse => {
						const clientIds = (clientsResponse.data?.clients ?? []).map(client => client.id).filter(Boolean);
						if (!clientIds.length) {
							if (requestId !== this.requestId) return;
							this.state.set({ loading: false, error: null, data: [] });
							return;
						}
						const { startIso, endIso } = getLocalCalendarDayBoundsIso();
						ordersSub = this.apollo
							.query<ManagerDashboardOrdersQueryData>({
								query: MANAGER_DASHBOARD_ORDERS_QUERY,
								variables: {
									filter: { clientIds, dateFrom: startIso, dateTo: endIso, limit: 200 },
								},
								fetchPolicy: 'network-only',
							})
							.subscribe({
								next: ordersResponse => {
									if (requestId !== this.requestId) return;
									this.state.set({
										loading: false,
										error: null,
										data: ordersResponse.data?.orders ?? [],
									});
								},
								error: (error: { message?: string }) => {
									if (requestId !== this.requestId) return;
									this.state.set({
										loading: false,
										error: error.message ?? 'Failed to load orders.',
										data: null,
									});
								},
							});
					},
					error: (error: { message?: string }) => {
						if (requestId !== this.requestId) return;
						this.state.set({
							loading: false,
							error: error.message ?? 'Failed to resolve manager clients.',
							data: null,
						});
					},
				});
			onCleanup(() => {
				clientsSub.unsubscribe();
				ordersSub?.unsubscribe();
			});
		});
	}

	openOrder(orderId: number): void {
		void this.router.navigate(['/layout/admin/orders'], { queryParams: { id: orderId } });
	}

	protected readonly formatRub = formatRub;

	setMode(mode: OrdersFilterMode): void {
		this.mode.set(mode);
	}
}
