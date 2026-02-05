import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { TagModule } from 'primeng/tag';
import { ButtonModule } from 'primeng/button';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';

type TaskStatus = 'open' | 'in_progress' | 'done';
type TaskPriority = 'low' | 'medium' | 'high';

interface TaskItem {
	id: string;
	title: string;
	clientName: string;
	clientEmail: string;
	clientId: number;
	role: string;
	contractor: string;
	responsible: string;
	assignee: string;
	createdAt: string;
	dueDate: string;
	status: TaskStatus;
	priority: TaskPriority;
	weight: number;
	subtasksCount: number;
	description?: string;
}

@Component({
	selector: 'ets-admin-task-detail',
	standalone: true,
	imports: [
		CommonModule,
		RouterModule,
		TagModule,
		ButtonModule,
		FormsModule,
		InputTextModule,
		ReactiveFormsModule,
		SelectModule,
	],
	templateUrl: './task-detail.component.html',
	styleUrl: './task-detail.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskDetailComponent implements OnInit {
	private route = inject(ActivatedRoute);
	private fb = new FormBuilder();

	private tasks = signal<TaskItem[]>([
		{
			id: 'task_1',
			title: 'Позвонить клиенту по счету #4581',
			clientName: 'Иванов Иван',
			clientEmail: 'ivanov@example.com',
			clientId: 101,
			role: 'Менеджер по продажам',
			contractor: 'ООО «ИнжСтройПодряд»',
			responsible: 'Смирнова Анна',
			assignee: 'Петров Петр',
			createdAt: '2026-02-05',
			dueDate: '2026-02-10',
			status: 'open',
			priority: 'high',
			weight: 5,
			subtasksCount: 2,
			description: 'Уточнить оплату по счету #4581 и согласовать дату поставки.',
		},
		{
			id: 'task_2',
			title: 'Уточнить сроки отгрузки',
			clientName: 'ООО «ТехноТрак»',
			clientEmail: 'supply@technotrack.ru',
			clientId: 202,
			role: 'Куратор клиента',
			contractor: 'ООО «ТехПоставщик»',
			responsible: 'Козлов Сергей',
			assignee: 'Петров Петр',
			createdAt: '2026-02-04',
			dueDate: '2026-02-09',
			status: 'in_progress',
			priority: 'medium',
			weight: 3,
			subtasksCount: 4,
			description: 'Запросить у склада подтверждение по срокам отгрузки партии №182.',
		},
		{
			id: 'task_3',
			title: 'Подтвердить оплату по договору 17/24',
			clientName: 'ООО «Логистик Плюс»',
			clientEmail: 'info@logplus.ru',
			clientId: 303,
			role: 'Аккаунт-менеджер',
			contractor: 'ООО «ЛогистикСервис»',
			responsible: 'Смирнова Анна',
			assignee: 'Ильина Мария',
			createdAt: '2026-02-03',
			dueDate: '2026-02-12',
			status: 'done',
			priority: 'low',
			weight: 2,
			subtasksCount: 1,
			description: 'Получить платежку и обновить статус договора 17/24.',
		},
	]);

	// Текущая задача для отображения / редактирования
	task = signal<TaskItem | null>(null);

	// Режим редактирования
	isEditing = signal<boolean>(false);

	// Реактивная форма для редактирования полей задачи
	taskForm!: FormGroup;

	// Комментарии
	comments = signal<{ id: number; author: string; text: string; createdAt: string }[]>([
		{
			id: 1,
			author: 'Системный пользователь',
			text: 'Задача создана.',
			createdAt: '2026-02-05 10:00',
		},
	]);

	newCommentText = '';

	ngOnInit(): void {
		this.initForm();
		const idParam = this.route.snapshot.paramMap.get('id') ?? '';
		const taskId = `task_${idParam}`;
		const found = this.tasks().find(t => t.id === taskId) ?? null;
		this.task.set(found);
		if (found) {
			this.setFormFromTask(found);
		}
	}

	private initForm(): void {
		this.taskForm = this.fb.group({
			title: [''],
			clientName: [''],
			clientEmail: [''],
			clientId: [null],
			role: [''],
			contractor: [''],
			responsible: [''],
			assignee: [''],
			createdAt: [{ value: '', disabled: true }],
			dueDate: [''],
			status: [{ value: '', disabled: true }],
			priority: ['medium'],
			weight: [1],
			subtasksCount: [0],
			description: [''],
		});
	}

	private setFormFromTask(task: TaskItem): void {
		if (!this.taskForm) return;
		this.taskForm.patchValue({
			title: task.title,
			clientName: task.clientName,
			clientEmail: task.clientEmail,
			clientId: task.clientId,
			role: task.role,
			contractor: task.contractor,
			responsible: task.responsible,
			assignee: task.assignee,
			createdAt: task.createdAt,
			dueDate: task.dueDate,
			status: task.status,
			priority: task.priority,
			weight: task.weight,
			subtasksCount: task.subtasksCount,
			description: task.description ?? '',
		});
	}

	startEdit(): void {
		const current = this.task();
		if (!current) return;
		this.setFormFromTask(current);
		this.isEditing.set(true);
	}

	cancelEdit(): void {
		const current = this.task();
		if (!current) {
			this.isEditing.set(false);
			return;
		}
		this.setFormFromTask(current);
		this.isEditing.set(false);
	}

	saveTask(): void {
		const current = this.task();
		if (!current) return;

		const formValue = this.taskForm.getRawValue() as {
			title: string;
			clientName: string;
			clientEmail: string;
			clientId: number | null;
			role: string;
			contractor: string;
			responsible: string;
			assignee: string;
			createdAt: string;
			dueDate: string;
			status: TaskStatus | '';
			priority: TaskPriority;
			weight: number;
			subtasksCount: number;
			description: string;
		};

		const updated: TaskItem = {
			...current,
			title: formValue.title?.trim() || current.title,
			clientName: formValue.clientName?.trim() || current.clientName,
			clientEmail: formValue.clientEmail?.trim() || current.clientEmail,
			clientId: formValue.clientId ?? current.clientId,
			role: formValue.role?.trim() || current.role,
			contractor: formValue.contractor?.trim() || current.contractor,
			responsible: formValue.responsible?.trim() || current.responsible,
			assignee: formValue.assignee?.trim() || current.assignee,
			dueDate: formValue.dueDate || current.dueDate,
			priority: formValue.priority ?? current.priority,
			weight: formValue.weight || current.weight,
			subtasksCount: formValue.subtasksCount || current.subtasksCount,
			description: formValue.description?.trim() ?? current.description,
		};

		this.tasks.update(list => list.map(t => (t.id === updated.id ? updated : t)));
		this.task.set(updated);
		this.isEditing.set(false);
	}

	addComment(): void {
		const text = this.newCommentText.trim();
		if (!text) return;

		const now = new Date();
		const ts = `${now.toISOString().slice(0, 10)} ${now.toTimeString().slice(0, 5)}`;

		const current = this.comments();
		const nextId = (current[current.length - 1]?.id ?? 0) + 1;

		this.comments.set([
			...current,
			{
				id: nextId,
				author: 'Менеджер',
				text,
				createdAt: ts,
			},
		]);

		this.newCommentText = '';
	}
}
