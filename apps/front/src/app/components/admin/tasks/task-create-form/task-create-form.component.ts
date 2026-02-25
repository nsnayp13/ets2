import {
	ChangeDetectionStrategy,
	Component,
	inject,
	Input,
	OnChanges,
	output,
	signal,
	SimpleChanges,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
	FormBuilder,
	FormGroup,
	FormsModule,
	ReactiveFormsModule,
	Validators,
} from '@angular/forms';
import { Apollo } from 'apollo-angular';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { Textarea } from 'primeng/textarea';
import { CheckboxModule } from 'primeng/checkbox';
import { DatePicker } from 'primeng/datepicker';
import { UniSelectLookupComponent } from '../../../../shared/components/uni-select-lookup';
import {
	createUserLookupConfig,
	createGetUserQuery,
	createGetUsersQuery,
} from '../../../../shared/components/uni-select-lookup';
import type { UserFilterInput } from '@common/back-gql/graphql';
import {
	CREATE_TASKS_FOR_CLIENTS,
	GET_COMPANIES_BY_IDS,
	GET_ACCOUNTS_BY_IDS,
	GET_CLIENTS_BY_IDS,
	type GetCompaniesByIdsResponse,
	type GetAccountsByIdsResponse,
	type GetClientsByIdsResponse,
	type CompanyItem,
	type AccountItem,
	type ClientItem,
} from './task-create-form.graphql';

export interface TaskCreateFormValue {
	title: string;
	description: string;
	dateDeadline: Date | null;
	responsibleForClient: boolean;
	userId: number | null;
}

export interface TaskCreateFormProps {
	companyIds?: number[];
	onSubmit?: (value: TaskCreateFormValue) => void;
	onCancel?: () => void;
}

@Component({
	selector: 'ets-admin-task-create-form',
	standalone: true,
	imports: [
		CommonModule,
		FormsModule,
		ReactiveFormsModule,
		ButtonModule,
		InputTextModule,
		Textarea,
		CheckboxModule,
		DatePicker,
		UniSelectLookupComponent,
	],
	templateUrl: './task-create-form.component.html',
	styleUrl: './task-create-form.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskCreateFormComponent implements OnChanges {
	private fb = new FormBuilder();
	private apollo = inject(Apollo);

	/** Выбранные company IDs (2-й столбец таблицы). */
	@Input() companyIds: number[] = [];

	/** Выбранные account IDs (1-й столбец, когда нет company_id). */
	@Input() accountIds: number[] = [];

	/** Выбранные client IDs (company_department). */
	@Input() clientIds: number[] = [];

	/** Колбэки из popup (onSubmit, onCancel). */
	@Input() componentProps?: TaskCreateFormProps;

	form!: FormGroup;

	/** Компании, аккаунты и клиенты по переданным id (загружаются через GQL в форме). */
	companies = signal<CompanyItem[]>([]);
	accounts = signal<AccountItem[]>([]);
	clients = signal<ClientItem[]>([]);
	loadingCompanies = signal(false);
	loadingAccounts = signal(false);
	loadingClients = signal(false);

	/** Отправка формы (значения + закрыть). */
	readonly submitForm = output<TaskCreateFormValue>();
	/** Успешное создание задач (количество). */
	readonly tasksCreated = output<number>();
	/** Ошибка при создании. */
	readonly createError = output<string>();
	/** Отмена. */
	readonly cancel = output<void>();

	submitting = signal(false);
	/** Сообщение об успешном создании (количество задач). */
	successMessage = signal<string | null>(null);

	/** Конфиг user lookup: активные, роли 34 и 35. */
	private readonly userBaseFilter: UserFilterInput = { active: true, roleIds: [34, 35] };
	userLookupConfig = createUserLookupConfig({
		placeholder: 'Выберите ответственного',
		filterPlaceholder: 'Введите минимум 3 символа для поиска...',
		baseFilter: this.userBaseFilter,
	});
	getUserQuery = createGetUserQuery();
	getUsersQuery = createGetUsersQuery(this.userBaseFilter);

	constructor() {
		this.initForm();
	}

	ngOnChanges(changes: SimpleChanges): void {
		if (changes['companyIds'] || changes['accountIds'] || changes['clientIds']) {
			this.loadCompaniesAccountsAndClients();
		}
	}

	private loadCompaniesAccountsAndClients(): void {
		const cIds = this.companyIds?.length ? this.companyIds : [];
		const aIds = this.accountIds?.length ? this.accountIds : [];
		const clIds = this.clientIds?.length ? this.clientIds : [];
		if (cIds.length > 0) {
			this.loadingCompanies.set(true);
			this.apollo
				.query<GetCompaniesByIdsResponse>({
					query: GET_COMPANIES_BY_IDS,
					variables: { filter: { ids: cIds } },
					fetchPolicy: 'network-only',
				})
				.subscribe({
					next: res => {
						this.companies.set(res.data?.companies ?? []);
						this.loadingCompanies.set(false);
					},
					error: () => this.loadingCompanies.set(false),
				});
		} else {
			this.companies.set([]);
		}
		if (aIds.length > 0) {
			this.loadingAccounts.set(true);
			this.apollo
				.query<GetAccountsByIdsResponse>({
					query: GET_ACCOUNTS_BY_IDS,
					variables: { filter: { ids: aIds } },
					fetchPolicy: 'network-only',
				})
				.subscribe({
					next: res => {
						this.accounts.set(res.data?.accounts ?? []);
						this.loadingAccounts.set(false);
					},
					error: () => this.loadingAccounts.set(false),
				});
		} else {
			this.accounts.set([]);
		}
		if (clIds.length > 0) {
			this.loadingClients.set(true);
			this.apollo
				.query<GetClientsByIdsResponse>({
					query: GET_CLIENTS_BY_IDS,
					variables: { filter: { ids: clIds } },
					fetchPolicy: 'network-only',
				})
				.subscribe({
					next: res => {
						this.clients.set(res.data?.clients ?? []);
						this.loadingClients.set(false);
					},
					error: () => this.loadingClients.set(false),
				});
		} else {
			this.clients.set([]);
		}
	}

	private initForm(): void {
		this.form = this.fb.group({
			title: ['', Validators.required],
			description: [''],
			dateDeadline: [null as Date | null],
			responsibleForClient: [true],
			userId: [null as number | null],
		});
	}

	get responsibleForClient(): boolean {
		return !!this.form.get('responsibleForClient')?.value;
	}

	/** Галочка «Ответственный за клиента» только при выборе именно клиентов (CRM client = company_department), НЕ компаний.
	 * companyIds = компании, clientIds = клиенты (другая сущность). */
	get onlyClientIdsSelected(): boolean {
		const companyIdsLen = this.companyIds?.length ?? 0;
		const accountIdsLen = this.accountIds?.length ?? 0;
		const clientIdsLen = this.clientIds?.length ?? 0;
		return clientIdsLen > 0 && companyIdsLen === 0 && accountIdsLen === 0;
	}

	/** Показывать поле «Ответственный»: во всех случаях, кроме «только clientIds и галочка включена». */
	get showResponsibleLookup(): boolean {
		return !this.onlyClientIdsSelected || !this.responsibleForClient;
	}

	/** Количество задач: по числу компаний + аккаунтов + клиентов; если нет связанных — 1 */
	get taskCreateCount(): number {
		const c =
			(this.companyIds?.length ?? 0) +
			(this.accountIds?.length ?? 0) +
			(this.clientIds?.length ?? 0);
		return c > 0 ? c : 1;
	}

	/** Подпись кнопки: «Создать 1 задачу» / «Создать N задачи» / «Создать N задач» */
	get createButtonLabel(): string {
		const n = this.taskCreateCount;
		const last = n % 10;
		const last2 = n % 100;
		let word: string;
		if (last2 >= 11 && last2 <= 14) word = 'задач';
		else if (last === 1) word = 'задачу';
		else if (last >= 2 && last <= 4) word = 'задачи';
		else word = 'задач';
		return `Создать ${n} ${word}`;
	}

	onSubmit(): void {
		if (this.form.invalid) return;
		const companyIds = this.companyIds ?? [];
		const accountIds = this.accountIds ?? [];
		const clientIds = this.clientIds ?? [];
		const onlyClients = clientIds.length > 0 && companyIds.length === 0 && accountIds.length === 0;
		// userId из формы используем всегда, кроме случая «только clientIds и галочка включена»
		const useResponsibleForClient = onlyClients && !!this.form.value.responsibleForClient;
		const rawUserId = this.form.value.userId ?? null;
		const userIdFromForm = typeof rawUserId === 'object' && rawUserId !== null && 'id' in rawUserId
			? (rawUserId as { id: number }).id
			: rawUserId as number | null;

		const value: TaskCreateFormValue = {
			title: this.form.value.title ?? '',
			description: this.form.value.description ?? '',
			dateDeadline: this.form.value.dateDeadline ?? null,
			responsibleForClient: !!this.form.value.responsibleForClient,
			userId: useResponsibleForClient ? null : userIdFromForm,
		};
		if (companyIds.length === 0 && accountIds.length === 0 && clientIds.length === 0) {
			this.createError.emit('Выберите хотя бы одну компанию, аккаунт или клиента');
			return;
		}
		// Только для client можно «ответственный за клиента»; для company/account — всегда явный userId
		const responsibleForClient = onlyClients && value.responsibleForClient;
		const userId = value.userId ?? null;
		const needUserId = companyIds.length > 0 || accountIds.length > 0 || (onlyClients && !value.responsibleForClient);
		if (needUserId && userId == null) {
			this.createError.emit('Укажите ответственного');
			return;
		}
		this.submitting.set(true);
		this.apollo
			.mutate({
				mutation: CREATE_TASKS_FOR_CLIENTS,
				variables: {
					input: {
						companyIds: companyIds.length ? companyIds : undefined,
						accountIds: accountIds.length ? accountIds : undefined,
						clientIds: clientIds.length ? clientIds : undefined,
						title: value.title,
						shortDescription: value.description || undefined,
						content: value.description || undefined,
						dateDeadline: value.dateDeadline ?? undefined,
						responsibleForClient,
						userId: userId ?? undefined,
					},
				},
			})
			.subscribe({
				next: res => {
					this.submitting.set(false);
					const list = (res.data as any)?.createTasksForClients ?? [];
					const count = Array.isArray(list) ? list.length : 0;
					this.successMessage.set(count > 0 ? `Задачи успешно созданы: ${count}` : null);
					this.componentProps?.onSubmit?.(value);
					this.submitForm.emit(value);
					this.tasksCreated.emit(count);
				},
				error: err => {
					this.submitting.set(false);
					const msg = err?.message ?? err?.graphQLErrors?.[0]?.message ?? 'Ошибка создания задач';
					this.createError.emit(String(msg));
				},
			});
	}

	onCancel(): void {
		this.componentProps?.onCancel?.();
		this.cancel.emit();
	}
}
