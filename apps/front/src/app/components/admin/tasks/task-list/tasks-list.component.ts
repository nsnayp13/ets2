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
import { DatePicker } from 'primeng/datepicker';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { GET_TASKS, GetTasksResponse } from '@app/pages/admin/tasks-page/tasks-page.graphql';
import type { TaskOutput, UserOutput } from '@common/back-gql/graphql';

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
		DatePicker,
	],
	templateUrl: './tasks-list.component.html',
	styleUrl: './tasks-list.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TasksListComponent implements OnInit {
	private router = inject(Router);
	private route = inject(ActivatedRoute);
	private fb = new FormBuilder();
	private apollo = inject(Apollo);

	tasks = signal<TaskOutput[]>([]);
	tasksLoading = signal<boolean>(true);

	/** Период для фильтра (по умолчанию последние 7 дней). Используется в календаре и в getTasksFilter(). */
	periodRange: [Date, Date] = (() => {
		const end = new Date();
		const start = new Date();
		start.setDate(start.getDate() - 6);
		return [start, end];
	})();

	// Уникальные ответственные (user) из загруженных задач для фильтра и формы
	responsibles = computed(() => {
		const names = [
			...new Set(
				this.tasks().map(t => this.userDisplay(t.user)).filter(Boolean),
			),
		] as string[];
		return names.length ? names : ['—'];
	});
	responsibleOptions = computed(() =>
		this.responsibles().map(name => ({ label: name, value: name })),
	);

	statusFilterOptions = [
		{ label: 'Все', value: 'all' as const },
		{ label: 'Открыта', value: 'open' as const },
		{ label: 'Завершена', value: 'done' as const },
	];

	responsibleFilterOptions = computed(() => [
		{ label: 'Все', value: 'all' as const },
		...this.responsibles().map(name => ({ label: name, value: name })),
	]);

	selectedTaskId = signal<string>('');
	selectedTaskModel: TaskOutput | null = null;

	searchTerm = signal<string>('');
	filterStatus = signal<'all' | 'open' | 'done'>('all');
	filterResponsible = signal<string | 'all'>('all');

	// Добавление задачи
	isAddDialogVisible = false;

	filtersForm!: FormGroup;
	addTaskForm!: FormGroup;

	filteredTasks = computed<TaskOutput[]>(() => {
		const term = this.searchTerm().toLowerCase();
		const status = this.filterStatus();
		const resp = this.filterResponsible();

		return this.tasks().filter(task => {
			const taskStatus = task.dateClose ? 'done' : 'open';
			const responsibleName = this.userDisplay(task.user);

			const matchesSearch =
				!term ||
				(task.title?.toLowerCase().includes(term) ?? false) ||
				responsibleName.toLowerCase().includes(term) ||
				(task.clientName?.toLowerCase().includes(term) ?? false) ||
				(task.shortDescription?.toLowerCase().includes(term) ?? false) ||
				(task.entityId?.toLowerCase().includes(term) ?? false);

			const matchesStatus = status === 'all' || taskStatus === status;
			const matchesResponsible = resp === 'all' || responsibleName === resp;

			return matchesSearch && matchesStatus && matchesResponsible;
		});
	});

	ngOnInit(): void {
		this.initFiltersForm();
		this.initAddTaskForm();
		this.loadTasks();
		// Открыть форму создания, если переход с clients-tables «Создать задачу» (openCreate=1)
		const openCreate = this.route.snapshot.queryParams['openCreate'];
		if (openCreate === '1') {
			setTimeout(() => this.showAddDialog(), 100);
		}
	}

	/** Фильтр по периоду из календаря (по умолчанию последние 7 дней). */
	private getTasksFilter(): { period: [string, string] } {
		const [start, end] = this.periodRange;
		return {
			period: [start.toISOString(), end.toISOString()],
		};
	}

	onPeriodChange(value: Date[] | [Date, Date] | null): void {
		if (value && Array.isArray(value) && value.length >= 2 && value[0] && value[1]) {
			this.periodRange = [value[0], value[1]];
			this.loadTasks();
		}
	}

	private loadTasks(): void {
		this.tasksLoading.set(true);
		const filter = this.getTasksFilter();

		this.apollo
			.query<GetTasksResponse>({
				query: GET_TASKS,
				variables: { filter },
				fetchPolicy: 'network-only',
			})
			.subscribe({
				next: result => {
					const list = result.data?.tasks ?? [];
					this.tasks.set(list);
					if (list.length) {
						this.selectedTaskId.set(String(list[0].id));
						this.selectedTaskModel = list[0];
					} else {
						this.selectedTaskId.set('');
						this.selectedTaskModel = null;
					}
					this.tasksLoading.set(false);
				},
				error: () => {
					this.tasks.set([]);
					this.tasksLoading.set(false);
				},
			});
	}

	/** Отображаемое имя пользователя (user/owner из TaskOutput, подгружаются через FK DataLoader на бэке). */
	userDisplay(u: UserOutput | null | undefined): string {
		if (!u) return '—';
		return (
			u.shortName ??
			([u.name, u.secondName, u.lastName].filter(Boolean).join(' ') || '—')
		);
	}

	/** Дата для отображения в таблице (YYYY-MM-DD). */
	formatDate(value: string | Date | null | undefined): string {
		if (value == null) return '—';
		const d = typeof value === 'string' ? new Date(value) : value;
		return isNaN(d.getTime()) ? '—' : d.toISOString().slice(0, 10);
	}

	private initFiltersForm(): void {
		this.filtersForm = this.fb.group({
			search: [''],
			status: ['all'],
			responsible: ['all'],
		});

		this.filtersForm.valueChanges.subscribe(val => {
			this.searchTerm.set((val.search ?? '').toString());
			this.filterStatus.set((val.status ?? 'all') as 'all' | 'open' | 'done');
			this.filterResponsible.set((val.responsible ?? 'all').toString());
		});
	}

	private initAddTaskForm(): void {
		this.addTaskForm = this.fb.group({
			title: ['', Validators.required],
			clientName: [''],
			clientEmail: [''],
			responsible: [this.responsibles()[0] ?? null],
			assignee: [''],
			dueDate: [''],
			weight: [1],
			subtasksCount: [0],
		});
	}

	get selectedTask(): TaskOutput | undefined {
		return this.tasks().find(t => String(t.id) === this.selectedTaskId());
	}

	selectTask(taskId: string): void {
		this.selectedTaskId.set(taskId);
		this.selectedTaskModel =
			this.tasks().find(t => String(t.id) === taskId) ?? null;
	}

	onRowSelect(event: TableRowSelectEvent<TaskOutput>): void {
		const data = Array.isArray(event?.data) ? event.data[0] : event?.data;
		if (data?.id) {
			this.selectTask(String(data.id));
		}
	}

	markDone(_taskId: string): void {
		// TODO: вызов updateTask mutation и refetch
		this.loadTasks();
	}

	editTask(taskId: string): void {
		// Переход в детальную задачу для редактирования
		this.openTask(taskId);
	}

	openTask(taskId: string): void {
		this.router.navigate(['/layout/admin/task', taskId]);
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
		// TODO: вызов createTask mutation и loadTasks()
		this.addTaskForm.reset({
			title: '',
			clientName: '',
			clientEmail: '',
			responsible: this.responsibles()[0] ?? null,
			assignee: '',
			dueDate: '',
			weight: 1,
			subtasksCount: 0,
		});
		this.isAddDialogVisible = false;
	}
}
