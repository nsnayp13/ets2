import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { SkeletonModule } from 'primeng/skeleton';
import { TagModule } from 'primeng/tag';

import type { ManagerDashboardTasksQueryData, WidgetState } from '../manager-dashboard.models';
import { MANAGER_DASHBOARD_TASKS_QUERY } from '../manager-dashboard-widgets.query';
import { buildTaskRows, tagSeverity } from '../manager-dashboard.utils';
import { ManagerDashboardWidgetFrameComponent } from './manager-dashboard-widget-frame.component';

type TasksMode = 'all' | 'overdue' | 'no-deadline';

@Component({
	selector: 'ets-manager-dashboard-tasks-widget',
	standalone: true,
	imports: [CommonModule, SkeletonModule, TagModule, ManagerDashboardWidgetFrameComponent],
	templateUrl: './manager-dashboard-tasks-widget.component.html',
	styleUrl: './manager-dashboard-tasks-widget.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ManagerDashboardTasksWidgetComponent {
	private readonly apollo = inject(Apollo);
	private readonly router = inject(Router);
	private requestId = 0;

	readonly userId = input.required<number>();
	readonly refreshToken = input(0);

	readonly mode = signal<TasksMode>('all');
	readonly modeOptions: TasksMode[] = ['all', 'overdue', 'no-deadline'];
	readonly state = signal<WidgetState<ManagerDashboardTasksQueryData>>({
		loading: true,
		error: null,
		data: null,
	});

	readonly rows = computed(() => {
		const rows = buildTaskRows(this.state().data?.tasks ?? []);
		if (this.mode() === 'overdue') return rows.filter(row => row.outOfDate);
		if (this.mode() === 'no-deadline') return rows.filter(row => row.deadlineLabel === 'No deadline' || row.deadlineLabel === 'Без срока');
		return rows;
	});

	readonly totals = computed(() => ({
		open: this.state().data?.tasks?.length ?? 0,
		overdue: (this.state().data?.tasks ?? []).filter(task => task.outOfDate).length,
	}));

	constructor() {
		effect(onCleanup => {
			const userId = this.userId();
			this.refreshToken();
			const requestId = ++this.requestId;
			this.state.set({ loading: true, error: null, data: null });
			const sub = this.apollo
				.query<ManagerDashboardTasksQueryData>({
					query: MANAGER_DASHBOARD_TASKS_QUERY,
					variables: { filter: { userIds: [userId], closed: false } },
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
							error: error.message ?? 'Failed to load tasks.',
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

	protected readonly tagSeverity = tagSeverity;

	setMode(mode: TasksMode): void {
		this.mode.set(mode);
	}
}
