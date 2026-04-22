import {
	ChangeDetectionStrategy,
	Component,
	Input,
	OnChanges,
	OnInit,
	SimpleChanges,
	inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
	FormBuilder,
	FormControl,
	FormGroup,
	ReactiveFormsModule,
	Validators,
} from '@angular/forms';
import { Apollo } from 'apollo-angular';
import { ApolloError } from '@apollo/client/core';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { ScrollPanel } from 'primeng/scrollpanel';
import { ButtonComponent } from '@ui/components/buttons/button/button.component';
import { FormActionsComponent } from '@app/shared/components/form-actions/form-actions.component';
import { ControlWrapComponent } from '@ui/components/form-control-wrap/control-wrap/control-wrap.component';
import { ControlViewComponent } from '@ui/components/form-control-wrap/control-view/control-view.component';
import { ControlComponent } from '@ui/components/form-control-wrap/control/control.component';
import { LoggerService } from '../../../../core/services/logger.service';
import {
	GET_DEPARTMENTS_QUERY,
	DepartmentsResponse,
} from '../../../../shared/graphql/departments/departments.query';
import {
	GET_USERS_CONSTRAINT_QUERY,
	UsersConstraintResponse,
} from '../../../../shared/graphql/users/users-constraint.query';
import { NotificationToastService } from '@shared/services/notification-toast.service';
import {
	CREATE_DEPARTMENT_WITH_RESPONSIBLE,
	CreateDepartmentWithResponsibleResponse,
} from '../graphql/department-create.graphql';
import { CompanyService } from '../services/company.service';
import { GET_COMPANY_WITH_DEPARTMENTS } from '../graphql/move-contractor.graphql';
import type { GetCompanyWithDepartmentsResponse } from '../graphql/move-contractor.graphql';
import { GET_COMPANY_BY_ID } from '../graphql/company.graphql';
import { resetInlineEditState } from '../shared/inline-edit-state.helper';

interface SelectOption {
	label: string;
	value: number;
}

interface DepartmentFormModel {
	departmentId: FormControl<number | null>;
	responsibleId: FormControl<number | null>;
}

@Component({
	selector: 'ets-department-form',
	standalone: true,
	imports: [
		CommonModule,
		ReactiveFormsModule,
		ScrollPanel,
		ButtonModule,
		SelectModule,
		ButtonComponent,
		FormActionsComponent,
		ControlWrapComponent,
		ControlViewComponent,
		ControlComponent,
	],
	templateUrl: './department-form.component.html',
	styleUrl: './department-form.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DepartmentFormComponent implements OnInit, OnChanges {
	@Input() companyId: number | null = null;
	private readonly fb = new FormBuilder();
	private readonly apollo = inject(Apollo);
	private readonly notifications = inject(NotificationToastService);
	private readonly logger = inject(LoggerService);
	private readonly companyService = inject(CompanyService);

	form!: FormGroup<DepartmentFormModel>;

	departments: SelectOption[] = [];
	responsibles: SelectOption[] = [];
	usedDepartmentIds: Set<number> = new Set();

	isLoadingDepartments = false;
	isLoadingResponsibles = false;
	isSaving = false;
	fieldEditModes: Record<string, boolean> = {};
	private originalValues: Record<string, number | null> = {};

	ngOnInit(): void {
		this.initForm();
		// Сначала загружаем занятые подразделения компании (сеть для актуальных данных),
		// затем строим список только из незанятых — создание возможно только если подразделения ещё нет в company
		this.loadUsedDepartments(true).then(() => this.loadDepartments());

		this.form
			.get('departmentId')
			?.valueChanges.subscribe(departmentId => this.onDepartmentChange(departmentId));
	}

	ngOnChanges(changes: SimpleChanges): void {
		if (changes['companyId'] && !changes['companyId'].firstChange && this.form) {
			// При смене компании перезагружаем занятые подразделения и список доступных
			this.loadUsedDepartments(true).then(() => this.loadDepartments());
			this.form.get('departmentId')?.setValue(null);
			this.form.get('responsibleId')?.setValue(null);
			this.responsibles = [];
		}
	}

	private initForm(): void {
		this.form = this.fb.group<DepartmentFormModel>({
			departmentId: this.fb.control<number | null>(null, {
				nonNullable: false,
				validators: [Validators.required],
			}),
			responsibleId: this.fb.control<number | null>(null, {
				nonNullable: false,
				validators: [Validators.required],
			}),
		});
	}

	private async loadUsedDepartments(forceNetwork = false): Promise<void> {
		if (!this.companyId) {
			return;
		}

		try {
			const result = await this.apollo
				.query<GetCompanyWithDepartmentsResponse>({
					query: GET_COMPANY_WITH_DEPARTMENTS,
					variables: { id: this.companyId },
					fetchPolicy: forceNetwork ? 'network-only' : 'cache-first',
				})
				.toPromise();

			const clients = result?.data?.company?.clients ?? [];
			this.usedDepartmentIds = new Set(
				clients.map(client => client.departmentId).filter((id): id is number => id != null),
			);
		} catch (error) {
			this.logger.error('[DepartmentForm] loadUsedDepartments error', error);
			this.usedDepartmentIds = new Set();
		}
	}

	private async loadDepartments(): Promise<void> {
		this.isLoadingDepartments = true;
		try {
			const result = await this.apollo
				.query<DepartmentsResponse>({
					query: GET_DEPARTMENTS_QUERY,
					fetchPolicy: 'cache-first',
				})
				.toPromise();

			const departments = result?.data?.departments ?? [];
			// Исключаем подразделения, которые уже используются для этой компании
			this.departments = departments
				.filter(d => !this.usedDepartmentIds.has(d.id))
				.map(d => ({
					value: d.id,
					label: d.title ?? String(d.id),
				}))
				.sort((a, b) => a.label.localeCompare(b.label, 'ru'));
		} catch (error) {
			this.logger.error('[DepartmentForm] loadDepartments error', error);
			this.departments = [];
		} finally {
			this.isLoadingDepartments = false;
		}
	}

	private async onDepartmentChange(departmentId: number | null): Promise<void> {
		this.form.get('responsibleId')?.reset(null);
		this.responsibles = [];

		if (!departmentId) {
			return;
		}

		this.isLoadingResponsibles = true;
		try {
			// На бэке пока нет отдельного запроса по ответственным за подразделение,
			// поэтому загружаем всех пользователей и даем выбрать из списка.
			const result = await this.apollo
				.query<UsersConstraintResponse>({
					query: GET_USERS_CONSTRAINT_QUERY,
					fetchPolicy: 'cache-first',
				})
				.toPromise();

			const users = result?.data?.users ?? [];
			this.responsibles = users
				.map(u => {
					const label =
						u.fullName ||
						u.shortName ||
						[u.lastName, u.name].filter(Boolean).join(' ') ||
						u.email ||
						`Пользователь #${u.id}`;
					return {
						value: u.id,
						label,
					};
				})
				.sort((a, b) => a.label.localeCompare(b.label, 'ru'));
		} catch (error) {
			this.logger.error('[DepartmentForm] load responsibles error', error);
			this.responsibles = [];
		} finally {
			this.isLoadingResponsibles = false;
		}
	}

	isFieldInEditMode(fieldName: string): boolean {
		return !!this.fieldEditModes[fieldName];
	}

	onFieldEditModeChange(fieldName: string, isEdit: boolean): void {
		if (isEdit) {
			const control = this.form.get(fieldName);
			this.originalValues[fieldName] = (control?.value as number | null) ?? null;
		}
		this.fieldEditModes[fieldName] = isEdit;
	}

	onFieldCancel(fieldName: 'departmentId' | 'responsibleId'): void {
		const control = this.form.get(fieldName);
		if (!control) {
			return;
		}
		control.setValue(this.originalValues[fieldName] ?? null, { emitEvent: true });
		control.markAsPristine();
		control.markAsUntouched();
		this.fieldEditModes[fieldName] = false;
	}

	fieldErrors(fieldName: 'departmentId' | 'responsibleId'): Record<string, unknown> | null {
		const control = this.form.get(fieldName);
		if (!control || !control.errors || (!control.touched && !control.dirty)) {
			return null;
		}
		return control.errors;
	}

	getDepartmentDisplayValue(): string {
		const value = this.form.get('departmentId')?.value;
		if (!value) {
			return '';
		}
		return this.departments.find(item => item.value === value)?.label ?? String(value);
	}

	getResponsibleDisplayValue(): string {
		const value = this.form.get('responsibleId')?.value;
		if (!value) {
			return '';
		}
		return this.responsibles.find(item => item.value === value)?.label ?? String(value);
	}

	async onSubmit(): Promise<void> {
		if (this.form.invalid) {
			this.form.markAllAsTouched();
			return;
		}

		const { departmentId, responsibleId } = this.form.getRawValue();
		if (!this.companyId || !departmentId || !responsibleId) {
			this.form.markAllAsTouched();
			return;
		}

		this.isSaving = true;
		try {
			const result = await this.apollo
				.mutate<CreateDepartmentWithResponsibleResponse>({
					mutation: CREATE_DEPARTMENT_WITH_RESPONSIBLE,
					variables: {
						companyId: this.companyId,
						departmentId,
						responsibleId,
					},
					fetchPolicy: 'no-cache',
					refetchQueries: this.companyId
						? [
								{
									query: GET_COMPANY_BY_ID,
									variables: { id: this.companyId },
									fetchPolicy: 'network-only' as const,
								},
							]
						: [],
					awaitRefetchQueries: true,
				})
				.toPromise();

			if (result?.data?.createDepartmentWithResponsible) {
				this.logger.info('[DepartmentForm] department + responsible created', {
					companyId: this.companyId,
					departmentId,
					responsibleId,
				});

				// refetchQueries уже обновил кэш Apollo с awaitRefetchQueries: true
				// Но нужно принудительно обновить стор, так как valueChanges может не сработать
				// из-за distinctUntilChanged
				// Небольшая задержка, чтобы дать серверу время сохранить данные
				await new Promise(resolve => setTimeout(resolve, 300));

				// Принудительно обновляем стор после создания клиента
				// queryRef.refetch() обновит valueChanges, а forceUpdate=true гарантирует обновление стора
				await this.companyService.refetch(true);

				// Обновляем список использованных подразделений с сервера
				await this.loadUsedDepartments(true);

				// Перезагружаем список подразделений, чтобы исключить только что созданное
				await this.loadDepartments();

				this.notifications.addToast('Подразделение успешно создано', 'ok');
				this.form.reset();
				this.form.markAsPristine();
				resetInlineEditState<number | null>(
					value => (this.fieldEditModes = value),
					value => (this.originalValues = value),
				);
			} else {
				this.notifications.addToast(
					'Не удалось создать подразделение. Попробуйте ещё раз или обратитесь к администратору.',
					'error',
				);
			}
		} catch (error: unknown) {
			this.logger.error('[DepartmentForm] submit error', error);

			// Извлекаем сообщение об ошибке из ApolloError
			let errorMessage = '';
			if (error instanceof ApolloError) {
				const graphQLError = error.graphQLErrors?.[0];
				const extensionsMessage =
					graphQLError?.extensions && typeof graphQLError.extensions === 'object'
						? (graphQLError.extensions as Record<string, unknown>)?.['message']
						: undefined;
				errorMessage =
					graphQLError?.message ||
					(typeof extensionsMessage === 'string' ? extensionsMessage : undefined) ||
					error.networkError?.message ||
					error.message ||
					'';
			} else if (error instanceof Error) {
				errorMessage = error.message;
			} else {
				errorMessage = String(error);
			}

			// Проверяем, является ли ошибка ошибкой дублирования подразделения
			const isDuplicateError =
				errorMessage.includes('already exists') ||
				errorMessage.includes('Client for company') ||
				errorMessage.includes('уже существует');

			if (isDuplicateError) {
				this.notifications.addToast(
					'Для этой компании уже существует клиент с выбранным подразделением. Выберите другое подразделение.',
					'error',
				);
				// Добавляем это подразделение в список использованных
				if (departmentId) {
					this.usedDepartmentIds.add(departmentId);
					// Перезагружаем список использованных подразделений с сервера для актуальности
					await this.loadUsedDepartments(true);
					// Обновляем список доступных подразделений (исключая использованные)
					await this.loadDepartments();
					// Сбрасываем выбор подразделения и ответственного
					this.form.get('departmentId')?.setValue(null);
					this.form.get('responsibleId')?.setValue(null);
					this.responsibles = [];
				}
			} else {
				this.notifications.addToast(
					'Ошибка при создании подразделения. Попробуйте ещё раз или обратитесь к администратору.',
					'error',
				);
			}
		} finally {
			// Всегда снимаем блокировку формы, чтобы пользователь мог продолжить работу
			this.isSaving = false;
		}
	}
}
