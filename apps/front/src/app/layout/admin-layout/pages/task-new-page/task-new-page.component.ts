import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { TaskCreateFormComponent, type TaskCreateFormValue } from '../../../../components/admin/tasks/task-create-form/task-create-form.component';
import { NotificationToastService } from '@shared/services/notification-toast.service';

/**
 * Страница создания задачи по ссылке: /layout/admin/task/new?companyIds=1,2&accountIds=3,4&clientIds=13730
 * Параметры из URL передаются в форму.
 */
@Component({
	selector: 'ets-admin-task-new-page',
	standalone: true,
	imports: [CommonModule, RouterModule, ButtonModule, TaskCreateFormComponent],
	templateUrl: './task-new-page.component.html',
	styleUrl: './task-new-page.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskNewPageComponent implements OnInit {
	private route = inject(ActivatedRoute);
	private router = inject(Router);
	private notificationToast = inject(NotificationToastService);

	companyIds = signal<number[]>([]);
	accountIds = signal<number[]>([]);
	clientIds = signal<number[]>([]);

	ngOnInit(): void {
		const q = this.route.snapshot.queryParamMap;
		this.companyIds.set(this.parseIds(q.get('companyIds')));
		this.accountIds.set(this.parseIds(q.get('accountIds')));
		this.clientIds.set(this.parseIds(q.get('clientIds')));
	}

	private parseIds(value: string | null): number[] {
		if (!value || typeof value !== 'string') return [];
		return value
			.split(',')
			.map(s => Number(s.trim()))
			.filter(n => !Number.isNaN(n) && n > 0);
	}

	onSubmit(_value: TaskCreateFormValue): void {
		this.router.navigate(['/layout/admin']);
	}

	onTasksCreated(count: number): void {
		this.notificationToast.addToast(`Создано задач: ${count}`, 'ok');
	}

	onCreateError(message: string): void {
		this.notificationToast.addToast(message, 'error');
	}

	onCancel(): void {
		this.router.navigate(['/layout/admin']);
	}
}
