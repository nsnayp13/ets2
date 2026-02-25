import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { Textarea } from 'primeng/textarea';
import { Apollo } from 'apollo-angular';
import {
	GET_TASK,
	CREATE_TASK_COMMENT,
	CLOSE_TASK,
	GetTaskResponse,
	CreateTaskCommentResponse,
	CloseTaskResponse,
	TaskWithComments,
	TaskCommentItem,
} from '@app/pages/admin/tasks-page/tasks-page.graphql';
import type { UserOutput } from '@common/back-gql/graphql';

@Component({
	selector: 'ets-admin-task-detail',
	standalone: true,
	imports: [CommonModule, RouterModule, ButtonModule, Textarea],
	templateUrl: './task-detail.component.html',
	styleUrl: './task-detail.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskDetailComponent implements OnInit {
	private route = inject(ActivatedRoute);
	private apollo = inject(Apollo);

	task = signal<TaskWithComments | null>(null);
	loading = signal<boolean>(true);
	commentText = signal<string>('');
	commentSending = signal<boolean>(false);
	closingTask = signal<boolean>(false);

	ngOnInit(): void {
		const id = this.route.snapshot.paramMap.get('id') ?? '';
		if (!id) {
			this.loading.set(false);
			return;
		}
		this.loadTask(id);
	}

	private loadTask(id: string): void {
		this.loading.set(true);
		this.apollo
			.query<GetTaskResponse>({
				query: GET_TASK,
				variables: { id },
				fetchPolicy: 'network-only',
			})
			.subscribe({
				next: result => {
					this.task.set(result.data?.task ?? null);
					this.loading.set(false);
				},
				error: () => {
					this.task.set(null);
					this.loading.set(false);
				},
			});
	}

	userDisplay(u: UserOutput | null | undefined): string {
		if (!u) return '—';
		return (
			u.shortName ??
			([u.name, u.secondName, u.lastName].filter(Boolean).join(' ') || '—')
		);
	}

	formatDate(value: string | Date | null | undefined): string {
		if (value == null) return '—';
		const d = typeof value === 'string' ? new Date(value) : value;
		return isNaN(d.getTime()) ? '—' : d.toLocaleString('ru-RU');
	}

	onCommentInput(e: Event): void {
		const target = e.target as HTMLTextAreaElement;
		this.commentText.set(target?.value ?? '');
	}

	commentAuthor(c: TaskCommentItem): string {
		return c.user?.shortName ?? '—';
	}

	commentDate(value: string | null | undefined): string {
		if (value == null) return '—';
		const d = new Date(value);
		return isNaN(d.getTime()) ? '—' : d.toLocaleString('ru-RU');
	}

	submitComment(): void {
		const t = this.task();
		const text = this.commentText().trim();
		if (!t?.id || !text) return;
		this.commentSending.set(true);
		this.apollo
			.mutate<CreateTaskCommentResponse>({
				mutation: CREATE_TASK_COMMENT,
				variables: { taskId: t.id, text },
			})
			.subscribe({
				next: () => {
					this.commentText.set('');
					this.commentSending.set(false);
					this.loadTask(t.id);
				},
				error: () => {
					this.commentSending.set(false);
				},
			});
	}

	closeTask(): void {
		const t = this.task();
		if (!t?.id || t.dateClose) return;
		this.closingTask.set(true);
		const dateClose = new Date();
		this.apollo
			.mutate<CloseTaskResponse>({
				mutation: CLOSE_TASK,
				variables: { id: t.id, dateClose: dateClose.toISOString() },
			})
			.subscribe({
				next: result => {
					this.closingTask.set(false);
					const updated = result.data?.updateTask;
					if (updated) {
						this.task.update(prev =>
							prev ? { ...prev, dateClose: updated.dateClose } : null,
						);
					} else {
						this.loadTask(t.id);
					}
				},
				error: () => {
					this.closingTask.set(false);
				},
			});
	}
}
