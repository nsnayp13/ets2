import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { map } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { SkeletonModule } from 'primeng/skeleton';

import { ManagerDashboardContextStore } from './manager-dashboard-context.store';
import type {
	ManagerDashboardShellQueryData,
	ManagerDashboardShellState,
	PortfolioFocus,
} from './manager-dashboard.models';
import {
	buildManagerDashboardSnapshotFilter,
	MANAGER_DASHBOARD_SHELL_QUERY,
} from './manager-dashboard-widgets.query';
import {
	PORTFOLIO_FILTER_LABELS,
	userDisplayName,
	userInitial,
	userPhotoUrl,
} from './manager-dashboard.utils';
import { ManagerDashboardAttentionWidgetComponent } from './widgets/manager-dashboard-attention-widget.component';
import { ManagerDashboardCallsWidgetComponent } from './widgets/manager-dashboard-calls-widget.component';
import { ManagerDashboardKpiStripWidgetComponent } from './widgets/manager-dashboard-kpi-strip-widget.component';
import { ManagerDashboardMonthlyPerformanceWidgetComponent } from './widgets/manager-dashboard-monthly-performance-widget.component';
import { ManagerDashboardOrdersWidgetComponent } from './widgets/manager-dashboard-orders-widget.component';
import { ManagerDashboardRefundsWidgetComponent } from './widgets/manager-dashboard-refunds-widget.component';
import { ManagerDashboardReactivationWidgetComponent } from './widgets/manager-dashboard-reactivation-widget.component';
import { ManagerDashboardShipmentsWidgetComponent } from './widgets/manager-dashboard-shipments-widget.component';
import { ManagerDashboardTasksWidgetComponent } from './widgets/manager-dashboard-tasks-widget.component';

@Component({
	selector: 'ets-manager-dashboard-page',
	standalone: true,
	imports: [
		CommonModule,
		ButtonModule,
		CardModule,
		SkeletonModule,
		ManagerDashboardKpiStripWidgetComponent,
		ManagerDashboardAttentionWidgetComponent,
		ManagerDashboardCallsWidgetComponent,
		ManagerDashboardOrdersWidgetComponent,
		ManagerDashboardRefundsWidgetComponent,
		ManagerDashboardShipmentsWidgetComponent,
		ManagerDashboardMonthlyPerformanceWidgetComponent,
		ManagerDashboardTasksWidgetComponent,
		ManagerDashboardReactivationWidgetComponent,
	],
	templateUrl: './manager-dashboard-page.component.html',
	styleUrl: './manager-dashboard-page.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
	providers: [ManagerDashboardContextStore],
})
export class ManagerDashboardPageComponent {
	private readonly route = inject(ActivatedRoute);
	private readonly apollo = inject(Apollo);
	readonly context = inject(ManagerDashboardContextStore);
	private requestId = 0;

	readonly userId = toSignal(
		this.route.paramMap.pipe(
			map(paramMap => {
				const raw = paramMap.get('userId') ?? '';
				const parsed = Number.parseInt(raw, 10);
				return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
			}),
		),
		{ initialValue: null },
	);

	readonly state = signal<ManagerDashboardShellState>({
		loading: true,
		error: null,
		data: null,
	});

	readonly user = computed(() => this.state().data?.user ?? null);

	readonly toolbarDate = computed(() =>
		new Date().toLocaleDateString('ru-RU', { day: '2-digit', month: 'short', year: 'numeric' }),
	);

	readonly sideMenuItems = [
		{ icon: 'pi pi-home', label: 'Дашборд', active: true },
		{ icon: 'pi pi-bolt', label: 'Фокус дня' },
		{ icon: 'pi pi-phone', label: 'Звонки' },
		{ icon: 'pi pi-shopping-cart', label: 'Заказы' },
		{ icon: 'pi pi-replay', label: 'Возвраты' },
		{ icon: 'pi pi-send', label: 'Отгрузки' },
		{ icon: 'pi pi-check-square', label: 'Задачи' },
		{ icon: 'pi pi-users', label: 'Клиенты' },
	];

	readonly portfolioFocusOptions: PortfolioFocus[] = ['urgent', 'monitor', 'all'];

	constructor() {
		effect(() => {
			this.context.setUserId(this.userId());
		});

		effect(() => {
			this.context.setCanShowAbsoluteSums(this.state().data?.canShowAbsoluteSums ?? false);
		});

		effect(onCleanup => {
			const userId = this.userId();
			this.context.refreshToken();
			if (userId == null) {
				this.state.set({ loading: false, error: null, data: null });
				return;
			}
			const requestId = ++this.requestId;
			this.state.set({ loading: true, error: null, data: null });
			const sub = this.apollo
				.query<ManagerDashboardShellQueryData>({
					query: MANAGER_DASHBOARD_SHELL_QUERY,
					variables: {
						userId,
						snapshotFilter: buildManagerDashboardSnapshotFilter(userId),
					},
					fetchPolicy: 'network-only',
				})
				.subscribe({
					next: response => {
						if (requestId !== this.requestId) return;
						const snapshotUser = response.data?.managerSalesPlanSnapshots?.[0]?.manager ?? null;
						const user = snapshotUser ?? response.data?.user ?? null;
						const sectionId = user?.section?.id ?? user?.sectionId ?? null;
						const allowed = new Set(response.data?.managerKpiAllowedSectionIds ?? []);
						this.state.set({
							loading: false,
							error: null,
							data: {
								user,
								sectionId,
								canShowAbsoluteSums: sectionId != null && allowed.has(sectionId),
							},
						});
					},
					error: (error: { message?: string }) => {
						if (requestId !== this.requestId) return;
						this.state.set({
							loading: false,
							error: error.message ?? 'Failed to load dashboard context.',
							data: null,
						});
					},
				});
			onCleanup(() => sub.unsubscribe());
		});
	}

	onRefresh(): void {
		this.context.refresh();
	}

	onPortfolioFocusChange(focus: PortfolioFocus): void {
		this.context.setPortfolioFocus(focus);
	}

	protected readonly portfolioFilterLabels = PORTFOLIO_FILTER_LABELS;
	protected readonly userDisplayName = userDisplayName;
	protected readonly userInitial = userInitial;
	protected readonly userPhotoUrl = userPhotoUrl;
}
