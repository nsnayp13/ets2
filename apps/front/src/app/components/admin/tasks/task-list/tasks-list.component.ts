import {
	ChangeDetectionStrategy,
	Component,
	computed,
	inject,
	OnInit,
	signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
	FormBuilder,
	FormGroup,
	FormsModule,
	ReactiveFormsModule,
	Validators,
} from '@angular/forms';
import { TableModule, TableRowSelectEvent } from 'primeng/table';
import { SelectModule } from 'primeng/select';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { Router, RouterModule } from '@angular/router';

type TaskStatus = 'open' | 'in_progress' | 'done';
type TaskPriority = 'low' | 'medium' | 'high';

interface TaskItem {
	id: string;
	title: string;
	clientName: string;
	clientEmail: string;
	clientId: number;
	responsible: string;
	assignee: string;
	createdAt: string;
	dueDate: string;
	status: TaskStatus;
	priority: TaskPriority;
	weight: number;
	subtasksCount: number;
}

@Component({
	selector: 'ets-admin-tasks-list',
	standalone: true,
	imports: [
		CommonModule,
		FormsModule,
		ReactiveFormsModule,
		RouterModule,
		TableModule,
		SelectModule,
		ButtonModule,
		TagModule,
		DialogModule,
		InputTextModule,
	],
	templateUrl: './tasks-list.component.html',
	styleUrl: './tasks-list.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TasksListComponent implements OnInit {
	private router = inject(Router);
	private fb = new FormBuilder();

	// Мок‑данные задач
	tasks = signal<TaskItem[]>([
		{
			id: 'task_1',
			title: 'Позвонить клиенту по счету #4581',
			clientName: 'Иванов Иван',
			clientEmail: 'ivanov@example.com',
			clientId: 101,
			responsible: 'Смирнова Анна',
			assignee: 'Петров Петр',
			createdAt: '2026-02-05',
			dueDate: '2026-02-10',
			status: 'open',
			priority: 'high',
			weight: 5,
			subtasksCount: 2,
		},
		{
			id: 'task_2',
			title: 'Уточнить сроки отгрузки',
			clientName: 'ООО «ТехноТрак»',
			clientEmail: 'supply@technotrack.ru',
			clientId: 202,
			responsible: 'Козлов Сергей',
			assignee: 'Петров Петр',
			createdAt: '2026-02-04',
			dueDate: '2026-02-09',
			status: 'in_progress',
			priority: 'medium',
			weight: 3,
			subtasksCount: 4,
		},
		{
			id: 'task_3',
			title: 'Подтвердить оплату по договору 17/24',
			clientName: 'ООО «Логистик Плюс»',
			clientEmail: 'info@logplus.ru',
			clientId: 303,
			responsible: 'Смирнова Анна',
			assignee: 'Ильина Мария',
			createdAt: '2026-02-03',
			dueDate: '2026-02-12',
			status: 'done',
			priority: 'low',
			weight: 2,
			subtasksCount: 1,
		},
	]);

	// Список сотрудников для выбора ответственного
	responsibles = ['Смирнова Анна', 'Козлов Сергей', 'Петров Петр', 'Ильина Мария'];
	responsibleOptions = this.responsibles.map(name => ({ label: name, value: name }));

	statusFilterOptions = [
		{ label: 'Все', value: 'all' as const },
		{ label: 'Открыта', value: 'open' as TaskStatus },
		{ label: 'В работе', value: 'in_progress' as TaskStatus },
		{ label: 'Завершена', value: 'done' as TaskStatus },
	];

	responsibleFilterOptions = [
		{ label: 'Все', value: 'all' as const },
		...this.responsibles.map(name => ({ label: name, value: name })),
	];

	priorityOptions = [
		{ label: 'Высокий', value: 'high' as TaskPriority },
		{ label: 'Средний', value: 'medium' as TaskPriority },
		{ label: 'Низкий', value: 'low' as TaskPriority },
	];

	selectedTaskId = signal<string>('task_1');
	selectedTaskModel: TaskItem | null = null;

	// Фильтры (signals, чтобы filteredTasks реагировал на изменения)
	searchTerm = signal<string>('');
	filterStatus = signal<TaskStatus | 'all'>('all');
	filterResponsible = signal<string | 'all'>('all');

	// Добавление задачи
	isAddDialogVisible = false;

	filtersForm!: FormGroup;
	addTaskForm!: FormGroup;

	filteredTasks = computed<TaskItem[]>(() => {
		const term = this.searchTerm().toLowerCase();
		const status = this.filterStatus();
		const resp = this.filterResponsible();

		return this.tasks().filter(task => {
			const matchesSearch =
				!term ||
				task.title.toLowerCase().includes(term) ||
				task.clientName.toLowerCase().includes(term) ||
				task.clientEmail.toLowerCase().includes(term);

			const matchesStatus = status === 'all' || task.status === status;
			const matchesResponsible = resp === 'all' || task.responsible === resp;

			return matchesSearch && matchesStatus && matchesResponsible;
		});
	});

	ngOnInit(): void {
		this.initFiltersForm();
		this.initAddTaskForm();
	}

	private initFiltersForm(): void {
		this.filtersForm = this.fb.group({
			search: [''],
			status: ['all'],
			responsible: ['all'],
		});

		this.filtersForm.valueChanges.subscribe(val => {
			this.searchTerm.set((val.search ?? '').toString());
			this.filterStatus.set((val.status ?? 'all') as TaskStatus | 'all');
			this.filterResponsible.set((val.responsible ?? 'all').toString());
		});
	}

	private initAddTaskForm(): void {
		this.addTaskForm = this.fb.group({
			title: ['', Validators.required],
			clientName: [''],
			clientEmail: [''],
			responsible: [this.responsibles[0] ?? null],
			assignee: [''],
			dueDate: [''],
			priority: ['medium' as TaskPriority],
			weight: [1],
			subtasksCount: [0],
		});
	}

	get selectedTask(): TaskItem | undefined {
		return this.tasks().find(t => t.id === this.selectedTaskId());
	}

	selectTask(taskId: string): void {
		this.selectedTaskId.set(taskId);
		this.selectedTaskModel = this.tasks().find(t => t.id === taskId) ?? null;
	}

	onRowSelect(event: TableRowSelectEvent<TaskItem>): void {
		const data = Array.isArray(event?.data) ? event.data[0] : event?.data;
		if (data?.id) {
			this.selectTask(data.id);
		}
	}

	changeResponsible(taskId: string, newResponsible: string): void {
		this.tasks.update(list =>
			list.map(task =>
				task.id === taskId ? { ...task, responsible: newResponsible } : task,
			),
		);
	}

	markDone(taskId: string): void {
		this.tasks.update(list =>
			list.map(task => {
				if (task.id !== taskId) return task;
				const nextStatus: TaskStatus = task.status === 'done' ? 'open' : 'done';
				return { ...task, status: nextStatus };
			}),
		);
	}

	editTask(taskId: string): void {
		// Переход в детальную задачу для редактирования
		this.openTask(taskId);
	}

	openTask(taskId: string): void {
		// Навигация на admin/task/:id (из task_1 -> 1)
		const slug = taskId.replace('task_', '');
		this.router.navigate(['/admin/task', slug]);
	}

	showAddDialog(): void {
		this.isAddDialogVisible = true;
	}

	hideAddDialog(): void {
		this.isAddDialogVisible = false;
	}

	resetFilters(): void {
		this.filtersForm.setValue({
			search: '',
			status: 'all',
			responsible: 'all',
		});
	}

	addTask(): void {
		const form = this.addTaskForm.value;
		const title = (form.title ?? '').toString().trim();
		if (!title) return;

		const currentTasks = this.tasks();
		const nextIndex = currentTasks.length + 1;
		const id = `task_${nextIndex}`;
		const clientId = 100 + nextIndex;

		const dueDateStr = (form.dueDate as string) || '';
		const createdAtStr = new Date().toISOString().slice(0, 10);

		const newTask: TaskItem = {
			id,
			title,
			clientName: (form.clientName as string) || 'Новый клиент',
			clientEmail: (form.clientEmail as string) || 'new@example.com',
			clientId,
			responsible: (form.responsible as string) || this.responsibles[0],
			assignee: (form.assignee as string) || 'Менеджер',
			createdAt: createdAtStr,
			dueDate: dueDateStr || createdAtStr,
			status: 'open',
			priority: (form.priority as TaskPriority) ?? 'medium',
			weight: (form.weight as number) || 1,
			subtasksCount: (form.subtasksCount as number) || 0,
		};

		this.tasks.set([newTask, ...currentTasks]);

		// Сброс формы
		this.addTaskForm.reset({
			title: '',
			clientName: '',
			clientEmail: '',
			responsible: this.responsibles[0] ?? null,
			assignee: '',
			dueDate: '',
			priority: 'medium',
			weight: 1,
			subtasksCount: 0,
		});

		this.isAddDialogVisible = false;
	}
}
