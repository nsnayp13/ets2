import {
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	HostListener,
	inject,
	Input,
	OnChanges,
	OnInit,
	SimpleChanges,
	signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
	FormBuilder,
	FormGroup,
	ReactiveFormsModule,
	Validators,
	ValidatorFn,
} from '@angular/forms';
import { Apollo } from 'apollo-angular';
import { ApolloError } from '@apollo/client/core';
import { map } from 'rxjs';
import { firstValueFrom } from 'rxjs';
import { gql } from '@apollo/client';
import {
	GET_CLIENT,
	PATCH_CLIENT,
	GetClientResponse,
	PatchClientResponse,
} from './client-form.graphql';
import { ClientOutput, ClientPatchInput } from '@common/back-gql/graphql';
import { NotificationToastService } from '@shared/services/notification-toast.service';
import { LoggerService } from '../../../../core/services/logger.service';
import { UserSignalStore } from '../../../../shared/signal-store/user.signal-store';
import {
	GET_DEPARTMENTS_QUERY,
	DepartmentsResponse,
} from '../../../../shared/graphql/departments/departments.query';
import { SelectModule } from 'primeng/select';
import { MultiSelectModule } from 'primeng/multiselect';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { Textarea } from 'primeng/textarea';
import { CheckboxModule } from 'primeng/checkbox';
import { ControlWrapComponent } from '@ui/components/form-control-wrap/control-wrap/control-wrap.component';
import { ControlViewComponent } from '@ui/components/form-control-wrap/control-view/control-view.component';
import { ControlComponent } from '@ui/components/form-control-wrap/control/control.component';
import { ButtonComponent } from '@ui/components/buttons/button/button.component';
import { HrComponent } from '@ui/components/hr/hr.component';
import { FormActionsComponent } from '@app/shared/components/form-actions/form-actions.component';
import { ClientPotentialWidgetComponent } from '../client-potential-widget/client-potential-widget.component';
import { TabbedComponent, TabConfig } from '../tabs-config.interface';
import { CustomValidatorErrorMessages } from '../../../../shared/components/form-base/validators/custom-validators';
import { UniSelectLookupComponent } from '../../../../shared/components/uni-select-lookup';
import {
	createUserLookupConfig,
	createGetUserQuery,
	createGetUsersQuery,
} from '../../../../shared/components/uni-select-lookup/user-select-lookup.example';
import { UserFilterInput } from '@common/back-gql/graphql';
import { resetInlineEditState } from '../shared/inline-edit-state.helper';

const SEARCH_USERS = gql`
	query SearchUsers($filter: UserFilterInput) {
		users(filter: $filter) {
			id
			name
			secondName
			lastName
			isFake
		}
	}
`;

interface SelectOption {
	label: string;
	value: number | string | boolean;
}

@Component({
	selector: 'ets-client-form',
	standalone: true,
	imports: [
		CommonModule,
		ReactiveFormsModule,
		SelectModule,
		MultiSelectModule,
		InputNumberModule,
		InputTextModule,
		ButtonModule,
		Textarea,
		CheckboxModule,
		ControlWrapComponent,
		ControlViewComponent,
		ControlComponent,
		ButtonComponent,
		FormActionsComponent,
		HrComponent,
		ClientPotentialWidgetComponent,
		UniSelectLookupComponent,
	],
	templateUrl: './client-form.component.html',
	styleUrl: './client-form.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClientFormComponent implements TabbedComponent, OnInit, OnChanges {
	private readonly fb = new FormBuilder();
	private readonly apollo = inject(Apollo);
	private readonly notificationService = inject(NotificationToastService);
	private readonly logger = inject(LoggerService);
	private readonly userStore = inject(UserSignalStore);
	readonly cdr = inject(ChangeDetectorRef);

	@Input() componentProps: { id?: number; clientId?: number } | undefined;

	/** Для совместимости с client-panel; новая форма управляет режимом по полям (fieldEditModes) */
	@Input() isEditMode = false;

	isLoading = false;
	fieldEditModes: Record<string, boolean> = {};
	private originalValues: Record<string, unknown> = {};
	private suppressChangeTracking = false;
	private hasManualChanges = false;

	clientForm!: FormGroup;

	departmentOptions: SelectOption[] = [];
	userOptions: SelectOption[] = []; // TODO: Удалить после миграции на uni-select-lookup

	// Конфигурация для uni-select-lookup пользователей
	userLookupConfig = createUserLookupConfig({
		placeholder: 'Выберите ответственного',
		filterPlaceholder: 'Введите минимум 3 символа для поиска...',
		baseFilter: { active: true } as UserFilterInput,
	});
	getUserQuery = createGetUserQuery();
	getUsersQuery = createGetUsersQuery({ active: true } as UserFilterInput);

	readonly typeServiceOptions: SelectOption[] = [
		{ label: 'Магазин / Перекуп', value: 1 },
		{ label: 'СТО общего назначения', value: 3 },
		{ label: 'СТО агрегатная мастерская', value: 4 },
		{ label: 'Спецтехника', value: 10 },
		{ label: 'Автопарк', value: 12 },
	];

	readonly statusOptions: SelectOption[] = [
		{ label: 'Действующий', value: 1 },
		{ label: 'Разовый', value: 9 },
		{ label: 'Забракованный', value: 2 },
		{ label: 'Нет контактов', value: 7 },
		{ label: 'Архивный', value: 4 },
	];

	/** Опции для «Специализация тип» (info.specialization_id) */
	readonly specializationOptions: SelectOption[] = [
		{ label: 'КПП', value: 1 },
		{ label: 'Редукторы', value: 2 },
		{ label: 'Сцепление', value: 3 },
		{ label: 'Моторка', value: 4 },
	];

	readonly param7Options: SelectOption[] = [
		{ label: '1', value: 1 },
		{ label: '2', value: 2 },
		{ label: '3', value: 3 },
		{ label: '4', value: 4 },
		{ label: '5', value: 5 },
		{ label: '6', value: 6 },
		{ label: '7', value: 7 },
		{ label: '8', value: 8 },
		{ label: '9', value: 9 },
		{ label: '10', value: 10 },
		{ label: 'более 10', value: 11 },
		{ label: 'Нет информации', value: 100 },
	];

	readonly param30Options: SelectOption[] = [
		{ label: 'Европа', value: 1 },
		{ label: 'Отечественные', value: 2 },
		{ label: 'Китай', value: 3 },
		{ label: 'Америка', value: 4 },
	];

	readonly automodelOptions: SelectOption[] = [
		{ label: 'Iveco', value: 1 },
		{ label: 'Man', value: 2 },
		{ label: 'Volvo', value: 3 },
		{ label: 'Renault', value: 5 },
		{ label: 'Mercedes', value: 6 },
		{ label: 'Kamaz', value: 7 },
		{ label: 'Daf', value: 8 },
		{ label: 'Scania', value: 9 },
		{ label: 'Другие', value: 0 },
	];

	/** Зафиксированный минимум потенциала: без права potential_edit нельзя ставить меньше */
	readonly fixedPotentialForValidation = signal<number | null>(null);

	@HostListener('window:beforeunload', ['$event'])
	handleBeforeUnload(event: BeforeUnloadEvent): void {
		if (this.hasFieldsInEditMode()) {
			event.preventDefault();
			event.returnValue = '';
		}
	}

	getTabsConfig(): TabConfig[] | null {
		return [
			{ value: '0', label: 'Информация' },
			{ value: '1', label: 'Встречи' },
			{ value: '2', label: 'История' },
		];
	}

	hasPotentialEditRight(): boolean {
		const rights = this.userStore.user()?.componentRights;
		return !!rights?.some(c => c.name === 'potential_edit');
	}

	potentialMinValidator(): ValidatorFn {
		return control => {
			if (this.hasPotentialEditRight()) return null;
			const minAllowed = this.fixedPotentialForValidation();
			if (minAllowed == null) return null;
			const v = control.value;
			if (v == null || v === '') return null;
			const num = Number(v);
			if (isNaN(num)) return null;
			if (num < minAllowed) return { potentialMin: { minAllowed, actual: num } };
			return null;
		};
	}

	onPotentialChange(value: number | null): void {
		this.clientForm?.get('potential')?.patchValue(value);
		this.fixedPotentialForValidation.set(value);
		this.cdr.markForCheck();
	}

	ngOnInit(): void {
		this.initForm();
		this.loadDepartments();
		this.loadUsers();
		this.setupStatusBrakValidators();
		this.setupTypeServiceVisibility();
	}

	ngOnChanges(changes: SimpleChanges): void {
		if (changes['componentProps']) {
			const id = this.componentProps?.id ?? this.componentProps?.clientId;
			if (id != null) {
				this.loadClient(id);
			} else {
				this.clientForm?.reset();
				this.fixedPotentialForValidation.set(null);
				resetInlineEditState(
					value => (this.fieldEditModes = value),
					value => (this.originalValues = value),
				);
				this.cdr.markForCheck();
			}
		}
	}

	private initForm(): void {
		this.clientForm = this.fb.group({
			id: [null],
			departmentId: [null, Validators.required],
			responsibleId: [null, Validators.required],
			typeServiceIds: [[], Validators.required],
			completless: [null],
			potential: [
				null,
				[Validators.required, Validators.min(0), this.potentialMinValidator()],
			],
			statusId: [null, Validators.required],
			statusBrakComment: [null],
			description: [null],
			specialization_id: [null],
			param2: [null],
			param3: [null],
			param4: [null],
			param5: [null],
			param6: [null],
			param7: [null],
			param8: [null],
			param9: [null],
			param10: [null],
			param11: [null],
			param14: [null],
			param30: [null],
			site: [null],
			automodelId: [null],
		});
		this.clientForm.valueChanges.subscribe(() => {
			if (this.suppressChangeTracking) return;
			this.hasManualChanges = true;
			this.cdr.markForCheck();
		});
	}

	private setupStatusBrakValidators(): void {
		this.clientForm?.get('statusId')?.valueChanges.subscribe(statusId => {
			const ctrl = this.clientForm?.get('statusBrakComment');
			if (!ctrl) return;
			if (statusId === 2) {
				ctrl.setValidators(Validators.required);
			} else {
				ctrl.clearValidators();
			}
			ctrl.updateValueAndValidity();
			this.cdr.markForCheck();
		});
	}

	/** Подписки на изменение типа сервиса и связанных полей — чтобы *ngIf (СТО/Автопарк, param7/param10/param11) обновлялись при OnPush */
	private setupTypeServiceVisibility(): void {
		const typeServiceIds$ = this.clientForm?.get('typeServiceIds')?.valueChanges;
		const specializationId$ = this.clientForm?.get('specialization_id')?.valueChanges;
		const param14$ = this.clientForm?.get('param14')?.valueChanges;
		if (typeServiceIds$) typeServiceIds$.subscribe(() => this.cdr.markForCheck());
		if (specializationId$) specializationId$.subscribe(() => this.cdr.markForCheck());
		if (param14$) param14$.subscribe(() => this.cdr.markForCheck());
	}

	private loadDepartments(): void {
		this.apollo
			.query<DepartmentsResponse>({
				query: GET_DEPARTMENTS_QUERY,
				fetchPolicy: 'network-only',
			})
			.pipe(map(result => result.data?.departments ?? []))
			.subscribe({
				next: deps => {
					this.departmentOptions = deps.map(d => ({
						label: d.title ?? `ID: ${d.id}`,
						value: d.id,
					}));
					this.cdr.markForCheck();
				},
				error: err => this.logger.error('[ClientForm] loadDepartments', err),
			});
	}

	private loadUsers(): void {
		this.apollo
			.query<{
				users?: Array<{
					id: number;
					name?: string | null;
					secondName?: string | null;
					lastName?: string | null;
				}>;
			}>({
				query: SEARCH_USERS,
				variables: { filter: {} },
				fetchPolicy: 'network-only',
			})
			.pipe(map(result => result.data?.users ?? []))
			.subscribe({
				next: users => {
					this.userOptions = users.map(u => {
						const name =
							[u.lastName, u.name, u.secondName].filter(Boolean).join(' ') ||
							`ID: ${u.id}`;
						return { label: name, value: u.id };
					});
					this.cdr.markForCheck();
				},
				error: err => this.logger.error('[ClientForm] loadUsers', err),
			});
	}

	private loadClient(id: number): void {
		this.isLoading = true;
		this.cdr.markForCheck();
		this.apollo
			.query<GetClientResponse>({
				query: GET_CLIENT,
				variables: { id },
				fetchPolicy: 'network-only',
			})
			.pipe(map(result => result.data?.client))
			.subscribe({
				next: client => {
					if (client) {
						this.populateForm(client);
						this.fixedPotentialForValidation.set(client.potential ?? null);
						this.applyResponsibleEditState(client.responsibleId ?? null);
					} else {
						this.clientForm?.reset();
					}
					this.isLoading = false;
					this.cdr.markForCheck();
				},
				error: (err: ApolloError) => {
					this.logger.error('[ClientForm] loadClient', err);
					this.notificationService.addToast(
						'Не удалось загрузить данные клиента',
						'error',
					);
					this.isLoading = false;
					this.cdr.markForCheck();
				},
			});
	}

	private populateForm(backend: ClientOutput): void {
		if (!this.clientForm) return;
		const info = (backend.info as Record<string, unknown>) ?? {};
		const typeServiceIds =
			backend.typeService &&
			Array.isArray(backend.typeService) &&
			backend.typeService.length > 0
				? backend.typeService.map(ts => ts.id)
				: [];
		this.suppressChangeTracking = true;
		this.clientForm.patchValue({
			id: backend.id,
			potential: backend.potential ?? null,
			departmentId: backend.departmentId ?? null,
			responsibleId: backend.responsibleId ?? null,
			typeServiceIds,
			statusId: backend.statusId ?? null,
			statusBrakComment: backend.statusBrakComment ?? null,
			completless: backend.completless ?? null,
			description: backend.description ?? null,
			specialization_id: Array.isArray(info['specialization_id'])
				? (info['specialization_id'] as number[])
				: null,
			param2: (info['param2'] as string) ?? null,
			param3: (info['param3'] as string) ?? null,
			param4: (info['param4'] as string) ?? null,
			param5: (info['param5'] as string) ?? null,
			param6: (info['param6'] as string) ?? null,
			param7: (info['param7'] as number) ?? null,
			param8: (info['param8'] as string) ?? null,
			param9: (info['param9'] as number) ?? null,
			param10: (info['param10'] as number) ?? null,
			param11: (info['param11'] as boolean) ?? null,
			param14: (info['param14'] as boolean) ?? null,
			param30: Array.isArray(info['param30']) ? (info['param30'] as number[]) : null,
			site: (info['site'] as string) ?? null,
			automodelId: Array.isArray(info['automodel_id'])
				? (info['automodel_id'] as number[])
				: null,
		});
		this.clientForm.markAsPristine();
		this.hasManualChanges = false;
		this.suppressChangeTracking = false;
		// statusBrak validators
		const statusId = backend.statusId ?? null;
		const ctrl = this.clientForm.get('statusBrakComment');
		if (ctrl) {
			if (statusId === 2) ctrl.setValidators(Validators.required);
			else ctrl.clearValidators();
			ctrl.updateValueAndValidity();
		}
	}

	private async applyResponsibleEditState(currentResponsibleId: number | null): Promise<void> {
		const canEdit = await this.canEditResponsibleField(currentResponsibleId);
		const control = this.clientForm?.get('responsibleId');
		if (!control) return;
		if (canEdit) control.enable();
		else control.disable();
		this.cdr.markForCheck();
	}

	private async canEditResponsibleField(currentValue?: number | null): Promise<boolean> {
		if (this.userStore.user()?.componentRights?.some(c => c.name === 'changeResponsible'))
			return true;
		if (!currentValue) return false;
		try {
			const result = await firstValueFrom(
				this.apollo.query<{ users?: Array<{ id: number; isFake?: boolean | null }> }>({
					query: SEARCH_USERS,
					variables: { filter: { ids: [currentValue] } },
					fetchPolicy: 'cache-first',
				}),
			);
			const user = result.data?.users?.find(u => u.id === currentValue);
			return user?.isFake === true;
		} catch {
			return false;
		}
	}

	private getFieldErrors(fieldName: string): { message: string } | null {
		const control = this.clientForm?.get(fieldName);
		if (!control || !control.errors || (!control.touched && !control.dirty)) return null;
		if (control.hasError('required')) return { message: 'Обязательное поле' };
		if (control.hasError('min')) {
			const min = control.errors['min'].min;
			return { message: `Минимальное значение: ${min}` };
		}
		if (control.hasError('minlength')) {
			const len = control.errors['minlength'].requiredLength;
			return { message: `Минимальная длина: ${len} символов` };
		}
		if (control.hasError('potentialMin')) {
			const err = control.errors['potentialMin'];
			return {
				message: CustomValidatorErrorMessages.getErrorMessage('potentialMin', err),
			};
		}
		return { message: 'Неверное значение' };
	}

	isFieldInEditMode(fieldName: string): boolean {
		return this.isEditMode || !!this.fieldEditModes[fieldName];
	}

	showInlineCancel(fieldName: string): boolean {
		return !this.isEditMode && this.isFieldInEditMode(fieldName);
	}

	hasFieldsInEditMode(): boolean {
		return Object.values(this.fieldEditModes).some(v => v === true);
	}

	onFieldEditModeChange(fieldName: string, isEdit: boolean): void {
		if (isEdit) {
			const control = this.clientForm?.get(fieldName);
			if (control) {
				this.originalValues[fieldName] = control.value;
				// При входе в режим редактирования активируем поле
				// Для responsibleId проверяем права отдельно
				if (fieldName === 'responsibleId') {
					// Асинхронно проверяем права и активируем поле
					this.applyResponsibleEditState(control.value).then(() => {
						this.cdr.markForCheck();
					});
				} else {
					// Для других полей просто активируем
					control.enable();
				}
			}
		}
		this.fieldEditModes[fieldName] = isEdit;
		this.cdr.markForCheck();
	}

	onFieldCancel(fieldName: string): void {
		const control = this.clientForm?.get(fieldName);
		if (control && this.originalValues[fieldName] !== undefined) {
			control.setValue(this.originalValues[fieldName], { emitEvent: false });
			control.markAsPristine();
			control.markAsUntouched();
		}
		this.fieldEditModes[fieldName] = false;
		delete this.originalValues[fieldName];
		this.hasManualChanges = this.hasUnsavedChanges();
		this.cdr.markForCheck();
	}

	onCancel(): void {
		const id = this.componentProps?.id ?? this.componentProps?.clientId;
		if (id != null) this.loadClient(id);
		else this.clientForm?.reset();
		resetInlineEditState(
			value => (this.fieldEditModes = value),
			value => (this.originalValues = value),
		);
		this.clientForm?.markAsPristine();
		this.hasManualChanges = false;
		this.cdr.markForCheck();
	}

	onSave(): void {
		this.logger.info('[ClientForm] onSave click', {
			id: this.clientForm?.get('id')?.value,
			invalid: this.clientForm?.invalid,
			hasUnsavedChanges: this.hasUnsavedChanges(),
			hasBlockingValidationErrors: this.hasBlockingValidationErrors(),
		});
		console.debug('[ClientForm] onSave click', {
			id: this.clientForm?.get('id')?.value,
			invalid: this.clientForm?.invalid,
			hasUnsavedChanges: this.hasUnsavedChanges(),
			hasBlockingValidationErrors: this.hasBlockingValidationErrors(),
		});
		if (!this.clientForm) return;
		if (this.hasBlockingValidationErrors()) {
			this.logger.warn('[ClientForm] onSave blocked: hasBlockingValidationErrors');
			console.warn('[ClientForm] onSave blocked: hasBlockingValidationErrors');
			// Подсвечиваем только те поля, которые пользователь реально редактировал/менял
			// и которые сейчас невалидны.
			Object.keys(this.clientForm.controls).forEach(key => {
				const control = this.clientForm.get(key);
				if (!control || control.disabled || !control.invalid) return;
				const isEdited = !!this.fieldEditModes[key];
				const isChanged = !!control.dirty;
				if (isEdited || isChanged) {
					control.markAsTouched();
				}
			});
			this.cdr.markForCheck();
			return;
		}

		const id = this.clientForm.get('id')?.value;
		if (id == null) {
			this.notificationService.addToast('ID клиента не найден', 'error');
			return;
		}

		const form = this.clientForm.value;
		const info: Record<string, string | number | boolean | number[] | null> = {};
		if (form.specialization_id != null) info['specialization_id'] = form.specialization_id;
		if (form.param2 != null) info['param2'] = form.param2;
		if (form.param3 != null) info['param3'] = form.param3;
		if (form.param4 != null) info['param4'] = form.param4;
		if (form.param5 != null) info['param5'] = form.param5;
		if (form.param6 != null) info['param6'] = form.param6;
		if (form.param7 != null) info['param7'] = form.param7;
		if (form.param8 != null) info['param8'] = form.param8;
		if (form.param9 != null) info['param9'] = form.param9;
		if (form.param10 != null) info['param10'] = form.param10;
		if (form.param11 != null) info['param11'] = form.param11;
		if (form.param14 != null) info['param14'] = form.param14;
		if (form.param30 != null) info['param30'] = form.param30;
		if (form.site != null) info['site'] = form.site;
		if (form.automodelId != null) info['automodel_id'] = form.automodelId;

		const input: ClientPatchInput = {
			id,
			potential: form.potential ?? undefined,
			departmentId: form.departmentId ?? undefined,
			responsibleId: form.responsibleId ?? undefined,
			typeServiceIds:
				form.typeServiceIds && form.typeServiceIds.length > 0
					? form.typeServiceIds
					: undefined,
			statusId: form.statusId ?? undefined,
			statusBrakComment: form.statusBrakComment ?? undefined,
			completless: form.completless ?? undefined,
			description: form.description ?? undefined,
			info: Object.keys(info).length > 0 ? info : undefined,
		};

		this.isLoading = true;
		this.cdr.markForCheck();
		this.apollo
			.mutate<PatchClientResponse>({
				mutation: PATCH_CLIENT,
				variables: { input },
				refetchQueries: [{ query: GET_CLIENT, variables: { id } }],
				fetchPolicy: 'network-only',
			})
			.pipe(map(result => result.data?.patchClient))
			.subscribe({
				next: () => {
					this.notificationService.addToast('Данные клиента сохранены', 'ok');
					resetInlineEditState(
						value => (this.fieldEditModes = value),
						value => (this.originalValues = value),
					);
					this.clientForm.markAsPristine();
					this.hasManualChanges = false;
					this.fixedPotentialForValidation.set(
						this.clientForm.get('potential')?.value ?? null,
					);
					// Перезагрузка клиента с сервера, чтобы форма получила актуальные данные (info, typeService и т.д.)
					this.loadClient(id);
					this.cdr.markForCheck();
				},
				error: (err: ApolloError) => {
					this.logger.error('[ClientForm] onSave', err);
					this.notificationService.addToast(
						err.graphQLErrors?.[0]?.message ?? 'Не удалось сохранить',
						'error',
					);
					this.isLoading = false;
					this.cdr.markForCheck();
				},
			});
	}

	/**
	 * Блокирующие ошибки — только для полей, которые редактируются или уже изменены.
	 * Это позволяет сохранять частичные правки даже у "грязных" исторических карточек,
	 * где есть старые пустые required-поля, которые пользователь сейчас не трогает.
	 */
	hasBlockingValidationErrors(): boolean {
		if (!this.clientForm) return true;
		return Object.keys(this.clientForm.controls).some(key => {
			const control = this.clientForm.get(key);
			if (!control || control.disabled || !control.invalid) return false;
			const isEdited = !!this.fieldEditModes[key];
			const isChanged = !!control.dirty;
			return isEdited || isChanged;
		});
	}

	hasUnsavedChanges(): boolean {
		return this.hasManualChanges || this.clientForm?.dirty || this.hasFieldsInEditMode();
	}

	// ——— helpers for template: invalid + errors + display value ———
	isResponsibleIdInvalid(): boolean {
		const c = this.clientForm?.get('responsibleId');
		return !!(c && c.invalid && (c.touched || c.dirty));
	}
	responsibleIdErrors() {
		return this.getFieldErrors('responsibleId');
	}
	getResponsibleIdDisplayValue(): string {
		const v = this.clientForm?.get('responsibleId')?.value;
		if (v == null) return '';
		const opt = this.userOptions.find(o => String(o.value) === String(v));
		return opt?.label ?? `ID: ${v}`;
	}

	isDepartmentIdInvalid(): boolean {
		const c = this.clientForm?.get('departmentId');
		return !!(c && c.invalid && (c.touched || c.dirty));
	}
	departmentIdErrors() {
		return this.getFieldErrors('departmentId');
	}
	getDepartmentIdDisplayValue(): string {
		const v = this.clientForm?.get('departmentId')?.value;
		if (v == null) return '';
		const opt = this.departmentOptions.find(o => String(o.value) === String(v));
		return opt?.label ?? `ID: ${v}`;
	}

	isTypeServiceIdsInvalid(): boolean {
		const c = this.clientForm?.get('typeServiceIds');
		return !!(c && c.invalid && (c.touched || c.dirty));
	}
	typeServiceIdsErrors() {
		return this.getFieldErrors('typeServiceIds');
	}
	getTypeServiceIdsDisplayValue(): string {
		const v = this.clientForm?.get('typeServiceIds')?.value as number[] | null;
		if (!v || !Array.isArray(v) || v.length === 0) return '';
		return v
			.map(id => this.typeServiceOptions.find(o => o.value === id)?.label ?? id)
			.join(', ');
	}

	isPotentialInvalid(): boolean {
		const c = this.clientForm?.get('potential');
		return !!(c && c.invalid && (c.touched || c.dirty));
	}
	potentialErrors() {
		return this.getFieldErrors('potential');
	}
	getPotentialDisplayValue(): string {
		const v = this.clientForm?.get('potential')?.value;
		return v != null ? Number(v).toLocaleString('ru-RU') + ' ₽' : '';
	}

	isStatusIdInvalid(): boolean {
		const c = this.clientForm?.get('statusId');
		return !!(c && c.invalid && (c.touched || c.dirty));
	}
	statusIdErrors() {
		return this.getFieldErrors('statusId');
	}
	getStatusIdDisplayValue(): string {
		const v = this.clientForm?.get('statusId')?.value;
		if (v == null) return '';
		const opt = this.statusOptions.find(o => o.value === v);
		return opt?.label ?? String(v);
	}

	isStatusBrakCommentInvalid(): boolean {
		const c = this.clientForm?.get('statusBrakComment');
		return !!(c && c.invalid && (c.touched || c.dirty));
	}
	statusBrakCommentErrors() {
		return this.getFieldErrors('statusBrakComment');
	}
	getStatusBrakCommentDisplayValue(): string {
		return this.clientForm?.get('statusBrakComment')?.value ?? '';
	}

	getDescriptionDisplayValue(): string {
		return this.clientForm?.get('description')?.value ?? '';
	}
	descriptionErrors() {
		return this.getFieldErrors('description');
	}
	isDescriptionInvalid(): boolean {
		const c = this.clientForm?.get('description');
		return !!(c && c.invalid && (c.touched || c.dirty));
	}

	getParamDisplayValue(name: string): string {
		const v = this.clientForm?.get(name)?.value;
		if (v == null || v === '') return '';
		if (typeof v === 'boolean') return v ? 'Да' : 'Нет';
		if (Array.isArray(v)) {
			if (name === 'typeServiceIds')
				return v
					.map(id => this.typeServiceOptions.find(o => o.value === id)?.label ?? id)
					.join(', ');
			if (name === 'specialization_id')
				return v
					.map(id => this.specializationOptions.find(o => o.value === id)?.label ?? id)
					.join(', ');
			if (name === 'param30')
				return v
					.map(id => this.param30Options.find(o => o.value === id)?.label ?? id)
					.join(', ');
			if (name === 'automodelId')
				return v
					.map(id => this.automodelOptions.find(o => o.value === id)?.label ?? id)
					.join(', ');
			return v.join(', ');
		}
		if (name === 'param7' || name === 'param10') {
			const opts = this.param7Options;
			const opt = opts.find(o => o.value === v);
			return opt?.label ?? String(v);
		}
		return String(v);
	}

	paramErrors(name: string) {
		return this.getFieldErrors(name);
	}
	isParamInvalid(name: string): boolean {
		const c = this.clientForm?.get(name);
		return !!(c && c.invalid && (c.touched || c.dirty));
	}

	loadingMessage(): string {
		return 'Загрузка данных клиента...';
	}

	/** СТО: typeServiceIds включает 3 или 4 */
	isSTO(): boolean {
		const v = this.clientForm?.get('typeServiceIds')?.value as number[] | null;
		return !!v && (v.includes(3) || v.includes(4));
	}
	/** Автопарк: typeServiceIds включает 12 */
	isAutopark(): boolean {
		const v = this.clientForm?.get('typeServiceIds')?.value as number[] | null;
		return !!v && v.includes(12);
	}
	/** Показывать param11 (Сами закупают запчасти?) только при param14 === false */
	showParam11(): boolean {
		return this.isAutopark() && this.clientForm?.get('param14')?.value === false;
	}
	/** Показывать param7 только для СТО и при выборе КПП (1) в specialization_id */
	showParam7(): boolean {
		if (!this.isSTO()) return false;
		const spec = this.clientForm?.get('specialization_id')?.value as number[] | null;
		return !!spec && spec.includes(1);
	}
	/** Показывать param10 только для СТО и при выборе Моторка (4) в specialization_id */
	showParam10(): boolean {
		if (!this.isSTO()) return false;
		const spec = this.clientForm?.get('specialization_id')?.value as number[] | null;
		return !!spec && spec.includes(4);
	}
}
