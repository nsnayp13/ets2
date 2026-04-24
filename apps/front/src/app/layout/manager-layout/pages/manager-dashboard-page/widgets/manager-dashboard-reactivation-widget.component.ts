import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { ProgressBarModule } from 'primeng/progressbar';
import { SkeletonModule } from 'primeng/skeleton';
import { TagModule } from 'primeng/tag';

import type { ManagerDashboardPortfolioQueryData, PortfolioFocus, WidgetState } from '../manager-dashboard.models';
import { MANAGER_DASHBOARD_CLIENTS_QUERY } from '../manager-dashboard-widgets.query';
import { buildPortfolioRows, tagSeverity } from '../manager-dashboard.utils';
import { ManagerDashboardWidgetFrameComponent } from './manager-dashboard-widget-frame.component';

@Component({
	selector: 'ets-manager-dashboard-reactivation-widget',
	standalone: true,
	imports: [CommonModule, ProgressBarModule, SkeletonModule, TagModule, ManagerDashboardWidgetFrameComponent],
	templateUrl: './manager-dashboard-reactivation-widget.component.html',
	styleUrl: './manager-dashboard-reactivation-widget.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ManagerDashboardReactivationWidgetComponent {
	private readonly apollo = inject(Apollo);
	private readonly router = inject(Router);
	private requestId = 0;

	readonly userId = input.required<number>();
	readonly portfolioFocus = input<PortfolioFocus>('urgent');
	readonly refreshToken = input(0);

	readonly state = signal<WidgetState<ManagerDashboardPortfolioQueryData>>({
		loading: true,
		error: null,
		data: null,
	});

	readonly rows = computed(() => buildPortfolioRows(this.state().data?.clients ?? [], this.portfolioFocus()));
	readonly totals = computed(() => ({
		total: this.rows().length,
		urgent: this.rows().filter(row => row.bucket === 'urgent').length,
		monitor: this.rows().filter(row => row.bucket === 'monitor').length,
	}));

	constructor() {
		effect(onCleanup => {
			const userId = this.userId();
			this.refreshToken();
			const requestId = ++this.requestId;
			this.state.set({ loading: true, error: null, data: null });
			const sub = this.apollo
				.query<ManagerDashboardPortfolioQueryData>({
					query: MANAGER_DASHBOARD_CLIENTS_QUERY,
					variables: { filter: { responsibleIds: [userId] } },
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
							error: error.message ?? 'Failed to load portfolio drift.',
							data: null,
						});
					},
				});
			onCleanup(() => sub.unsubscribe());
		});
	}

	openClientsPage(): void {
		void this.router.navigate(['/layout/admin/clients-tables']);
	}

	protected readonly tagSeverity = tagSeverity;
}
