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
	output,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators, AsyncValidatorFn } from '@angular/forms';
import { Apollo } from 'apollo-angular';
import { ApolloError } from '@apollo/client/core';
import { map } from 'rxjs';
import {
	GET_ACCOUNT,
	CREATE_ACCOUNT,
	UPDATE_ACCOUNT,
	SEARCH_CONTRACTORS_BY_ACCOUNT,
	GET_MIN_ORDER_SUM_OPTIONS,
	GetAccountResponse,
	CreateAccountResponse,
	UpdateAccountResponse,
	SearchContractorsByAccountResponse,
	GetMinOrderSumOptionsResponse,
} from './account-form.graphql';
import { AccountOutput, AccountPatchInput } from '@common/back-gql/graphql';
import { NotificationToastService } from '@shared/services/notification-toast.service';
import { LoggerService } from '../../../../core/services/logger.service';
import { UserSignalStore } from '../../../../shared/signal-store/user.signal-store';
import { SelectModule } from 'primeng/select';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { InputMaskModule } from 'primeng/inputmask';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { ControlWrapComponent } from '@ui/components/form-control-wrap/control-wrap/control-wrap.component';
import { ControlViewComponent } from '@ui/components/form-control-wrap/control-view/control-view.component';
import { ControlComponent } from '@ui/components/form-control-wrap/control/control.component';
import { ButtonComponent } from '@ui/components/buttons/button/button.component';
import { HrComponent } from '@ui/components/hr/hr.component';
import { FormActionsComponent } from '@app/shared/components/form-actions/form-actions.component';
import { TabbedComponent, TabConfig } from '../tabs-config.interface';
import { PhoneEmailValidationService } from '../services/phone-email-validation.service';
import { PhoneFormatPipe } from '../../../../shared/pipes/phone-format.pipe';
import { resetInlineEditState } from '../shared/inline-edit-state.helper';

interface SelectOption {
	label: string;
	value: number | string | boolean;
}

@Component({
	selector: 'ets-account-form',
	standalone: true,
	imports: [
		CommonModule,
		ReactiveFormsModule,
		SelectModule,
		InputNumberModule,
		InputTextModule,
		InputMaskModule,
		ButtonModule,
		CheckboxModule,
		ControlWrapComponent,
		ControlViewComponent,
		ControlComponent,
		ButtonComponent,
		FormActionsComponent,
		HrComponent,
		PhoneFormatPipe,
	],
	templateUrl: './account-form.component.html',
	styleUrl: './account-form.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccountFormComponent implements TabbedComponent, OnInit, OnChanges {
	private readonly fb = new FormBuilder();
	private readonly apollo = inject(Apollo);
	private readonly notificationService = inject(NotificationToastService);
	private readonly logger = inject(LoggerService);
	private readonly userStore = inject(UserSignalStore);
	private readonly phoneEmailValidation = inject(PhoneEmailValidationService);
	readonly cdr = inject(ChangeDetectorRef);

	/** Исходный телефон при редактировании — чтобы не считать «занятым» тот же номер. */
	private originalPhone: string | null = null;

	@Input() componentProps: { id?: number; clientId?: number } | undefined;
	@Input() isEditMode = false;
	/** Вызывается после успешного сохранения/создания (например, обновить дерево) */
	@Input() callback?: () => void;

	priceLevelContent = output<{ accountId?: number }>();

	isLoading = false;
	fieldEditModes: Record<string, boolean> = {};
	private originalValues: Record<string, unknown> = {};
	private suppressChangeTracking = false;
	private hasManualChanges = false;

	accountForm!: FormGroup;

	contractorOptions: SelectOption[] = [];
	minOrderSumOptions: SelectOption[] = [];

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
			{ value: '1', label: 'Уровень цен' },
		];
	}

	initPriceLevelTab(): void {
		const accountId = this.accountForm?.get('id')?.value;
		if (accountId) {
			this.priceLevelContent.emit({ accountId });
		}
	}

	userCan(right: string): boolean {
		return !!this.userStore.user()?.componentRights?.some(c => c.name === right);
	}

	/** Редактируемо ли поле с учётом прав (для отображения view/edit) */
	isFieldEditable(fieldName: string): boolean {
		const id = this.accountForm?.get('id')?.value;
		switch (fieldName) {
			case 'email':
				return !id || this.userCan('account_email_edit');
			case 'apiEnabled':
				return this.userCan('api_edit');
			case 'complexEnabled':
				return this.userCan('complex_enabled');
			default:
				return true;
		}
	}

	ngOnInit(): void {
		this.initForm();
		this.loadMinOrderSumOptions();
		this.applyComponentProps();
	}

	ngOnChanges(changes: SimpleChanges): void {
		if (changes['componentProps']) {
			this.applyComponentProps();
		}
	}

	private applyComponentProps(): void {
		if (!this.accountForm) return;
		const id = this.componentProps?.id;
		const clientId = this.componentProps?.clientId;
		if (id != null) {
			this.loadAccount(id);
		} else if (clientId != null) {
			// Режим создания: подставляем clientId, сбрасываем форму к пустой
			this.originalPhone = null;
			this.accountForm.patchValue({
				id: null,
				clientId,
				email: null,
				phone: null,
				name: null,
				secondName: null,
				lastName: null,
				active: true,
				apiEnabled: false,
				complexEnabled: false,
				hideCheap: false,
				hideCheapValue: null,
				maxHitCount: null,
				minOrderSum: null,
				branchId: null,
				contractorDefaultId: null,
			});
			this.contractorOptions = [];
			resetInlineEditState(
				value => (this.fieldEditModes = value),
				value => (this.originalValues = value),
			);
			this.cdr.markForCheck();
		} else {
			this.accountForm.reset();
			this.contractorOptions = [];
			resetInlineEditState(
				value => (this.fieldEditModes = value),
				value => (this.originalValues = value),
			);
			this.cdr.markForCheck();
		}
	}

	private initForm(): void {
		const emailValidators: (AsyncValidatorFn | null)[] = [
			this.phoneEmailValidation.emailTakenValidator(() => this.accountForm?.get('id')?.value ?? null),
		];
		const phoneValidators: (AsyncValidatorFn | null)[] = [
			this.phoneEmailValidation.phoneTakenValidator(
				undefined,
				() => this.originalPhone,
				() => this.accountForm?.get('clientId')?.value ?? null,
			),
		];
		this.accountForm = this.fb.group(
			{
				id: [null],
				clientId: [null],
				email: [
					null,
					{
						validators: [Validators.required, Validators.email],
						asyncValidators: emailValidators.filter(Boolean) as AsyncValidatorFn[],
						updateOn: 'change',
					},
				],
				phone: [
					null,
					{
						validators: [],
						asyncValidators: phoneValidators.filter(Boolean) as AsyncValidatorFn[],
						updateOn: 'change',
					},
				],
				name: [null],
				secondName: [null],
				lastName: [null],
				active: [true],
				apiEnabled: [false],
				complexEnabled: [false],
				hideCheap: [false],
				hideCheapValue: [null],
				maxHitCount: [null],
				minOrderSum: [null],
				branchId: [null],
				contractorDefaultId: [null],
				dateCreate: [null],
			},
		);
		this.accountForm.valueChanges.subscribe(() => {
			if (this.suppressChangeTracking) return;
			this.hasManualChanges = true;
			this.cdr.markForCheck();
		});
		// Показывать maxHitCount только при active — подписка для *ngIf
		this.accountForm.get('active')?.valueChanges.subscribe(() => this.cdr.markForCheck());
	}

	private loadContractors(accountId: number): void {
		this.apollo
			.query<SearchContractorsByAccountResponse>({
				query: SEARCH_CONTRACTORS_BY_ACCOUNT,
				variables: { filter: { accountId } },
				fetchPolicy: 'network-only',
			})
			.pipe(map(result => result.data?.searchContractors ?? []))
			.subscribe({
				next: list => {
					this.contractorOptions = list
						.filter(c => c.id != null)
						.map(c => ({ label: c.title ?? String(c.id), value: c.id as number }))
						.sort((a, b) => a.label.localeCompare(b.label, 'ru'));
					this.cdr.markForCheck();
				},
				error: err => this.logger.error('[AccountForm] loadContractors', err),
			});
	}

	private loadMinOrderSumOptions(): void {
		this.apollo
			.query<GetMinOrderSumOptionsResponse>({
				query: GET_MIN_ORDER_SUM_OPTIONS,
				fetchPolicy: 'network-only',
			})
			.pipe(map(result => result.data?.minOrderSumOptions ?? []))
			.subscribe({
				next: rows => {
					this.minOrderSumOptions = rows.map(row => ({
						label: row.label,
						value: row.id,
					}));
					this.cdr.markForCheck();
				},
				error: err => this.logger.error('[AccountForm] loadMinOrderSumOptions', err),
			});
	}

	private loadAccount(id: number): void {
		this.isLoading = true;
		this.cdr.markForCheck();
		this.apollo
			.query<GetAccountResponse>({
				query: GET_ACCOUNT,
				variables: { id },
				fetchPolicy: 'network-only',
			})
			.pipe(map(result => result.data?.account))
			.subscribe({
				next: account => {
					if (account) {
						this.populateForm(account);
						if (account.id != null) {
							this.loadContractors(account.id);
						}
					} else {
						this.accountForm?.reset();
					}
					this.isLoading = false;
					this.cdr.markForCheck();
				},
				error: (err: ApolloError) => {
					this.logger.error('[AccountForm] loadAccount', err);
					this.notificationService.addToast('Не удалось загрузить данные аккаунта', 'error');
					this.isLoading = false;
					this.cdr.markForCheck();
				},
			});
	}

	/**
	 * Нормализация номера для маски +7 (999) 999-99-99: 10 цифр без ведущей 7.
	 */
	private normalizePhoneForMask(phone: string | number | null | undefined): string | null {
		if (phone == null || phone === '') return null;
		const digits = String(phone).replace(/\D/g, '');
		if (!digits.length) return null;
		let clean = digits.startsWith('8') ? '7' + digits.slice(1) : digits;
		if (!clean.startsWith('7')) clean = '7' + clean;
		if (clean.length >= 11) clean = clean.slice(0, 11);
		if (clean.length === 11 && clean.startsWith('7')) return clean.slice(1);
		if (clean.length === 10) return clean;
		return null;
	}

	private populateForm(backend: AccountOutput): void {
		if (!this.accountForm) return;
		const rawPhone = backend.phone;
		this.originalPhone =
			rawPhone != null && String(rawPhone).trim() !== '' ? String(rawPhone) : null;
		const phoneForMask = this.normalizePhoneForMask(rawPhone);
		this.suppressChangeTracking = true;
		this.accountForm.patchValue({
			id: backend.id ?? null,
			clientId:
				((backend as unknown as { client?: { id?: number | null } | null })?.client?.id ??
					this.componentProps?.clientId ??
					null),
			email: backend.email ?? null,
			phone: phoneForMask ?? (backend.phone != null ? String(backend.phone) : null),
			name: backend.name ?? null,
			secondName: backend.secondName ?? null,
			lastName: backend.lastName ?? null,
			active: backend.active ?? true,
			apiEnabled: backend.apiEnabled ?? false,
			complexEnabled: backend.complexEnabled ?? false,
			hideCheap: backend.hideCheap ?? false,
			hideCheapValue: backend.hideCheapValue ?? null,
			maxHitCount: backend.maxHitCount ?? null,
			minOrderSum: backend.minOrderSum ?? null,
			branchId: backend.branchId ?? null,
			contractorDefaultId: backend.contractorDefaultId ?? null,
			dateCreate:
				backend.dateCreate != null
					? typeof backend.dateCreate === 'string'
						? backend.dateCreate
						: backend.dateCreate instanceof Date
							? backend.dateCreate.toLocaleString('ru-RU')
							: String(backend.dateCreate)
					: null,
		});
		this.accountForm.markAsPristine();
		this.hasManualChanges = false;
		this.suppressChangeTracking = false;
	}

	private getFieldErrors(fieldName: string): { message: string } | null {
		const control = this.accountForm?.get(fieldName);
		if (!control || !control.errors || (!control.touched && !control.dirty)) return null;
		if (control.hasError('required')) return { message: 'Обязательное поле' };
		if (control.hasError('email')) return { message: 'Некорректный email' };
		const emailExists = control.getError('emailExists');
		if (emailExists?.message) return { message: emailExists.message };
		const phoneExists = control.getError('phoneExists');
		if (phoneExists?.message) return { message: phoneExists.message };
		if (control.hasError('min')) {
			const min = control.errors['min']?.min;
			return { message: min != null ? `Минимальное значение: ${min}` : 'Неверное значение' };
		}
		if (control.hasError('minlength')) {
			const len = control.errors['minlength']?.requiredLength;
			return { message: len != null ? `Минимальная длина: ${len} символов` : 'Неверное значение' };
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
		if (!this.isFieldEditable(fieldName)) return;
		if (isEdit) {
			const control = this.accountForm?.get(fieldName);
			if (control) this.originalValues[fieldName] = control.value;
		}
		this.fieldEditModes[fieldName] = isEdit;
		this.cdr.markForCheck();
	}

	onFieldCancel(fieldName: string): void {
		const control = this.accountForm?.get(fieldName);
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
		const id = this.componentProps?.id;
		if (id != null) this.loadAccount(id);
		else {
			const clientId = this.componentProps?.clientId;
			this.accountForm?.patchValue({
				id: null,
				clientId: clientId ?? null,
				email: null,
				phone: null,
				name: null,
				secondName: null,
				lastName: null,
				active: true,
				apiEnabled: false,
				complexEnabled: false,
				hideCheap: false,
				hideCheapValue: null,
				maxHitCount: null,
				minOrderSum: null,
				branchId: null,
				contractorDefaultId: null,
			});
		}
		resetInlineEditState(
			value => (this.fieldEditModes = value),
			value => (this.originalValues = value),
		);
		this.accountForm?.markAsPristine();
		this.hasManualChanges = false;
		this.cdr.markForCheck();
	}

	onSave(): void {
		this.logger.info('[AccountForm] onSave click', {
			id: this.accountForm?.get('id')?.value,
			clientId: this.accountForm?.get('clientId')?.value,
			invalid: this.accountForm?.invalid,
			hasUnsavedChanges: this.hasUnsavedChanges(),
		});
		console.debug('[AccountForm] onSave click', {
			id: this.accountForm?.get('id')?.value,
			clientId: this.accountForm?.get('clientId')?.value,
			invalid: this.accountForm?.invalid,
			hasUnsavedChanges: this.hasUnsavedChanges(),
		});
		if (!this.accountForm) return;
		Object.keys(this.accountForm.controls).forEach(key => {
			this.accountForm.get(key)?.markAsTouched();
		});
		if (this.accountForm.invalid) {
			this.logger.warn('[AccountForm] onSave blocked: form.invalid');
			console.warn('[AccountForm] onSave blocked: form.invalid');
			return;
		}

		const id = this.accountForm.get('id')?.value;
		const clientId = this.accountForm.get('clientId')?.value;
		const form = this.accountForm.value;

		if (id != null) {
			const phoneForBackend = form.phone
				? this.phoneEmailValidation.normalizePhone(form.phone)
				: undefined;
			const input: AccountPatchInput = {
				id,
				email: form.email ?? undefined,
				phone: phoneForBackend ?? undefined,
				name: form.name ?? undefined,
				secondName: form.secondName ?? undefined,
				lastName: form.lastName ?? undefined,
				active: form.active ?? undefined,
				apiEnabled: form.apiEnabled ?? undefined,
				complexEnabled: form.complexEnabled ?? undefined,
				hideCheap: form.hideCheap ?? undefined,
				hideCheapValue: form.hideCheapValue ?? undefined,
				maxHitCount: form.maxHitCount ?? undefined,
				minOrderSum: form.minOrderSum ?? undefined,
				branchId: form.branchId ?? undefined,
				contractorDefaultId: form.contractorDefaultId ?? undefined,
			};
			this.isLoading = true;
			this.cdr.markForCheck();
			this.apollo
				.mutate<UpdateAccountResponse>({
					mutation: UPDATE_ACCOUNT,
					variables: { input },
					refetchQueries: [{ query: GET_ACCOUNT, variables: { id } }],
					fetchPolicy: 'network-only',
				})
				.pipe(map(result => result.data?.patchAccount))
				.subscribe({
					next: updated => {
						if (updated) this.populateForm(updated);
						this.notificationService.addToast('Данные аккаунта сохранены', 'ok');
						resetInlineEditState(
							value => (this.fieldEditModes = value),
							value => (this.originalValues = value),
						);
						this.accountForm.markAsPristine();
						this.hasManualChanges = false;
						this.callback?.();
						this.isLoading = false;
						this.cdr.markForCheck();
					},
					error: (err: ApolloError) => {
						this.logger.error('[AccountForm] onSave update', err);
						this.notificationService.addToast(
							err.graphQLErrors?.[0]?.message ?? 'Не удалось сохранить',
							'error',
						);
						this.isLoading = false;
						this.cdr.markForCheck();
					},
				});
		} else if (clientId != null) {
			this.isLoading = true;
			this.cdr.markForCheck();
			const phoneForBackend = form.phone
				? this.phoneEmailValidation.normalizePhone(form.phone)
				: undefined;
			const emailTrimmed =
				typeof form.email === 'string' ? form.email.trim() : form.email ?? '';
			this.apollo
				.mutate<CreateAccountResponse>({
					mutation: CREATE_ACCOUNT,
					variables: {
						input: {
							clientId,
							email: emailTrimmed ? emailTrimmed : undefined,
							phone: phoneForBackend ?? undefined,
							name: form.name ?? undefined,
							secondName: form.secondName ?? undefined,
							lastName: form.lastName ?? undefined,
							active: form.active ?? undefined,
							apiEnabled: form.apiEnabled ?? undefined,
							complexEnabled: form.complexEnabled ?? undefined,
							hideCheap: form.hideCheap ?? undefined,
							hideCheapValue: form.hideCheapValue ?? undefined,
							maxHitCount: form.maxHitCount ?? undefined,
							minOrderSum: form.minOrderSum ?? undefined,
							branchId: form.branchId ?? undefined,
							contractorDefaultId: form.contractorDefaultId ?? undefined,
						},
					},
					fetchPolicy: 'network-only',
				})
				.pipe(map(result => result.data?.createAccount))
				.subscribe({
					next: created => {
						if (created?.id) {
							this.populateForm(created);
							this.loadContractors(created.id);
							this.callback?.();
						}
						this.notificationService.addToast('Аккаунт создан', 'ok');
						resetInlineEditState(
							value => (this.fieldEditModes = value),
							value => (this.originalValues = value),
						);
						this.accountForm.markAsPristine();
						this.hasManualChanges = false;
						this.isLoading = false;
						this.cdr.markForCheck();
					},
					error: (err: ApolloError) => {
						this.logger.error('[AccountForm] onCreate', err);
						this.notificationService.addToast(
							err.graphQLErrors?.[0]?.message ?? 'Не удалось создать аккаунт',
							'error',
						);
						this.isLoading = false;
						this.cdr.markForCheck();
					},
				});
		} else {
			this.notificationService.addToast('Укажите клиента для создания аккаунта', 'error');
		}
	}

	// ——— helpers for template ———
	fieldErrors(fieldName: string) {
		return this.getFieldErrors(fieldName);
	}

	isFieldInvalid(fieldName: string): boolean {
		const c = this.accountForm?.get(fieldName);
		return !!(c && c.invalid && (c.touched || c.dirty));
	}

	getEmailDisplayValue(): string {
		return this.accountForm?.get('email')?.value ?? '';
	}
	getPhoneDisplayValue(): string {
		const v = this.accountForm?.get('phone')?.value;
		return v != null && v !== '' ? String(v) : '';
	}
	getNameDisplayValue(): string {
		return this.accountForm?.get('name')?.value ?? '';
	}
	getLastNameDisplayValue(): string {
		return this.accountForm?.get('lastName')?.value ?? '';
	}
	getActiveDisplayValue(): string {
		return this.accountForm?.get('active')?.value ? 'Включен' : 'Выключен';
	}
	getApiEnabledDisplayValue(): string {
		return this.accountForm?.get('apiEnabled')?.value ? 'Включен' : 'Выключен';
	}
	getComplexEnabledDisplayValue(): string {
		return this.accountForm?.get('complexEnabled')?.value ? 'Включен' : 'Выключен';
	}
	getHideCheapDisplayValue(): string {
		return this.accountForm?.get('hideCheap')?.value ? 'Включено' : 'Выключено';
	}
	getNumberDisplayValue(fieldName: string): string {
		const v = this.accountForm?.get(fieldName)?.value;
		return v != null && v !== '' ? String(v) : '';
	}
	getMinOrderSumDisplayValue(): string {
		const id = this.accountForm?.get('minOrderSum')?.value;
		if (id == null || id === '') return '';
		const option = this.minOrderSumOptions.find(o => o.value === id);
		return option?.label ?? `ID: ${id}`;
	}
	getContractorDisplayValue(): string {
		const v = this.accountForm?.get('contractorDefaultId')?.value;
		if (v == null) return '';
		const opt = this.contractorOptions.find(o => o.value === v);
		return opt?.label ?? `ID: ${v}`;
	}

	loadingMessage(): string {
		return 'Загрузка данных аккаунта...';
	}

	hasUnsavedChanges(): boolean {
		return this.hasManualChanges || this.accountForm?.dirty || this.hasFieldsInEditMode();
	}
}
