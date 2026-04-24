import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { forkJoin } from 'rxjs';
import { SkeletonModule } from 'primeng/skeleton';
import { TagModule } from 'primeng/tag';

import type {
	ManagerDashboardAttentionVm,
	ManagerDashboardPortfolioQueryData,
	ManagerDashboardTasksQueryData,
	PortfolioFocus,
	WidgetState,
} from '../manager-dashboard.models';
import { MANAGER_DASHBOARD_CLIENTS_QUERY, MANAGER_DASHBOARD_TASKS_QUERY } from '../manager-dashboard-widgets.query';
import { buildPortfolioRows, buildTaskRows, tagSeverity, toneLabel } from '../manager-dashboard.utils';
import { ManagerDashboardWidgetFrameComponent } from './manager-dashboard-widget-frame.component';

type AttentionData = {
	tasks: ManagerDashboardTasksQueryData['tasks'];
	clients: ManagerDashboardPortfolioQueryData['clients'];
};

@Component({
	selector: 'ets-manager-dashboard-attention-widget',
	standalone: true,
	imports: [CommonModule, SkeletonModule, TagModule, ManagerDashboardWidgetFrameComponent],
	templateUrl: './manager-dashboard-attention-widget.component.html',
	styleUrl: './manager-dashboard-attention-widget.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ManagerDashboardAttentionWidgetComponent {
	private readonly apollo = inject(Apollo);
	private readonly router = inject(Router);
	private requestId = 0;

	readonly userId = input.required<number>();
	readonly refreshToken = input(0);
	readonly portfolioFocus = input<PortfolioFocus>('urgent');

	readonly state = signal<WidgetState<AttentionData>>({
		loading: true,
		error: null,
		data: null,
	});

	readonly attention = computed((): ManagerDashboardAttentionVm => {
		const tasks = buildTaskRows(this.state().data?.tasks ?? []);
		const overdue = tasks.filter(task => task.outOfDate);
		if (overdue.length) {
			return {
				type: 'tasks',
				title: 'Просроченные задачи требуют внимания',
				subtitle: 'Сначала показаны просроченные задачи, чтобы менеджер быстро снял блокеры дня.',
				tone: 'danger',
				tasks: overdue.slice(0, 5),
			};
		}

		const focus = this.portfolioFocus() === 'all' ? 'urgent' : this.portfolioFocus();
		const clients = buildPortfolioRows(this.state().data?.clients ?? [], focus).filter(client =>
			this.portfolioFocus() === 'monitor' ? client.bucket !== 'stable' : client.bucket === 'urgent',
		);
		if (clients.length) {
			return {
				type: 'portfolio',
				title: 'Клиенты с риском просадки',
				subtitle: 'У этих клиентов самое сильное отклонение от привычного ритма закупок.',
				tone: 'warn',
				clients: clients.slice(0, 4),
			};
		}

		return {
			type: 'clear',
			title: 'Исполнение идёт по плану',
			subtitle: 'Сейчас не видно ни просроченных задач, ни критичного дрейфа по клиентам.',
			tone: 'success',
		};
	});

	readonly attentionTasks = computed(() => {
		const attention = this.attention();
		return attention.type === 'tasks' ? attention.tasks : [];
	});

	readonly attentionClients = computed(() => {
		const attention = this.attention();
		return attention.type === 'portfolio' ? attention.clients : [];
	});

	constructor() {
		effect(onCleanup => {
			const userId = this.userId();
			this.refreshToken();
			const requestId = ++this.requestId;
			this.state.set({ loading: true, error: null, data: null });
			const sub = forkJoin({
				tasksResponse: this.apollo.query<ManagerDashboardTasksQueryData>({
					query: MANAGER_DASHBOARD_TASKS_QUERY,
					variables: { filter: { userIds: [userId], closed: false } },
					fetchPolicy: 'network-only',
				}),
				clientsResponse: this.apollo.query<ManagerDashboardPortfolioQueryData>({
					query: MANAGER_DASHBOARD_CLIENTS_QUERY,
					variables: { filter: { responsibleIds: [userId] } },
					fetchPolicy: 'network-only',
				}),
			}).subscribe({
				next: ({ tasksResponse, clientsResponse }) => {
					if (requestId !== this.requestId) return;
					this.state.set({
						loading: false,
						error: null,
						data: {
							tasks: tasksResponse.data?.tasks ?? [],
							clients: clientsResponse.data?.clients ?? [],
						},
					});
				},
				error: (error: { message?: string }) => {
					if (requestId !== this.requestId) return;
					this.state.set({
						loading: false,
						error: error.message ?? 'Failed to load attention feed.',
						data: null,
					});
				},
			});
			onCleanup(() => sub.unsubscribe());
		});
	}

	openTask(taskId: string): void {
		void this.router.navigate(['/layout/admin/task', taskId]);
	}

	openTasksPage(): void {
		void this.router.navigate(['/layout/admin/tasks']);
	}

	openClientsPage(): void {
		void this.router.navigate(['/layout/admin/clients-tables']);
	}

	protected readonly tagSeverity = tagSeverity;
	protected readonly toneLabel = toneLabel;
}
