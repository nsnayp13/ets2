import {
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	computed,
	effect,
	inject,
	input,
	signal,
} from '@angular/core';
import { RelativeTimePipe } from '../../../../shared/pipes/relative-time.pipe';
import { PhoneFormatPipe } from '../../../../shared/pipes/phone-format.pipe';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import {
	ReactiveFormsModule,
	FormBuilder,
	FormGroup,
	FormControl,
	Validators,
	AbstractControl,
	ValidationErrors,
} from '@angular/forms';
import { StepsModule } from 'primeng/steps';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { AutoCompleteModule } from 'primeng/autocomplete';
import { SelectModule } from 'primeng/select';
import { InputMaskModule } from 'primeng/inputmask';
import { SelectButtonModule } from 'primeng/selectbutton';
import { MultiSelectModule } from 'primeng/multiselect';
import { CheckboxModule } from 'primeng/checkbox';
import { ContractorOutput } from '../../../../../../../common/back-gql/graphql';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { UserSignalStore } from '../../../../shared/signal-store/user.signal-store';
import { gql } from '@apollo/client';
import {
	GET_DEPARTMENTS_QUERY,
	DepartmentsResponse,
} from '../../../../shared/graphql/departments/departments.query';
import { SEARCH_CONTRACTORS } from '../contractor-form/contractor-form.graphql';
import { MenuItemCommandEvent } from 'primeng/api';
import {
	ACCOUNT_SOURCE_OPTIONS,
	type AccountSourceOption,
} from '../../../../shared/constants/account-source.constants';

// GraphQL запрос для поиска пользователей
const SEARCH_USERS = gql`
	query SearchUsers($filter: UserFilterInput) {
		users(filter: $filter) {
			id
			name
			secondName
			lastName
			fullName
			isFake
			accountId
			departmentId
			department {
				id
				title
			}
		}
	}
`;

// Типы клиента
export type ClientType = 'private' | 'legal';

// Интерфейс данных формы
export interface ClientCreateWizardData {
	// Шаг 1: Контакты (теперь первый)
	accountId?: number | null; // Если задан — email/phone только для отображения, без валидации
	email?: string | null;
	phone?: string | null;
	contactName?: string | null; // Имя контакта
	sourceId?: number | null; // Источник клиента
	openSite?: boolean | null; // Открыть сайт (чекбокс, по умолчанию true)

	// Шаг 2: Тип клиента
	clientType: ClientType | null;
	typeServiceIds?: number[]; // Типы клиента (обязательно выбрать хотя бы один)

	// Шаг 3: Данные в зависимости от типа
	// Для частного лица
	contractorFirstName?: string | null;
	contractorLastName?: string | null;
	// Для юридического лица
	selectedContractor?: ContractorOutput | null;

	// Шаг 4: Ответственный и отделы
	responsibleId: number | null;
	departmentId: number | null;
	companyName: string; // Название компании (обязательное поле)
}

// Интерфейс для шага
interface StepItem {
	label: string;
	command?: (event: MenuItemCommandEvent) => void;
	icon?: string;
}

@Component({
	selector: 'ets-client-create-wizard',
	standalone: true,
	imports: [
		CommonModule,
		RouterLink,
		ReactiveFormsModule,
		StepsModule,
		ButtonModule,
		InputTextModule,
		AutoCompleteModule,
		SelectModule,
		InputMaskModule,
		SelectButtonModule,
		MultiSelectModule,
		CheckboxModule,
		RelativeTimePipe,
		PhoneFormatPipe,
	],
	templateUrl: './client-create-wizard.component.html',
	styleUrl: './client-create-wizard.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClientCreateWizardComponent {
	private readonly apollo = inject(Apollo);
	private readonly userStore = inject(UserSignalStore);
	private readonly fb = inject(FormBuilder);
	private readonly cdr = inject(ChangeDetectorRef);

	/** Опциональные начальные данные формы (например, из формы лида: email, phone и др.) */
	readonly initialData = input<Partial<ClientCreateWizardData> | null | undefined>(undefined);

	// Текущий активный шаг (0-based)
	readonly activeIndex = signal<number>(0);
	private readonly _createdCompanyId = signal<number | null>(null);
	readonly createdCompanyId = this._createdCompanyId.asReadonly();

	// Отдельные формы для каждого шага
	readonly step1Form: FormGroup; // Контакты
	readonly step2Form: FormGroup; // Тип клиента
	readonly step3Form: FormGroup; // Данные клиента
	readonly step4Form: FormGroup; // Ответственный и отделы

	/** Если задан (из initialData), email и телефон только для отображения, без валидации */
	readonly accountId = signal<number | null>(null);

	// Данные формы
	private readonly _formData = signal<ClientCreateWizardData>({
		accountId: null,
		email: null,
		phone: null,
		contactName: null,
		sourceId: null,
		openSite: true, // По умолчанию включен
		clientType: null,
		contractorFirstName: null,
		contractorLastName: null,
		selectedContractor: null,
		responsibleId: null,
		departmentId: null,
		companyName: '',
	});

	// Геттер для доступа к данным формы
	readonly formData = this._formData.asReadonly();

	// Список шагов
	readonly items = computed<StepItem[]>(() => {
		const currentIndex = this.activeIndex();
		return [
			{
				label: 'Контакты',
				command: (_event: MenuItemCommandEvent) => this.goToStep(0),
				icon: currentIndex > 0 ? 'pi pi-check' : undefined,
			},
			{
				label: 'Тип клиента',
				command: (_event: MenuItemCommandEvent) => this.goToStep(1),
				icon: currentIndex > 1 ? 'pi pi-check' : undefined,
			},
			{
				label: 'Карточка',
				command: (_event: MenuItemCommandEvent) => this.goToStep(2),
				icon: currentIndex > 2 ? 'pi pi-check' : undefined,
			},
			{
				label: 'Ответственный',
				command: (_event: MenuItemCommandEvent) => this.goToStep(3),
				icon: currentIndex > 3 ? 'pi pi-check' : undefined,
			},
			{
				label: 'Завершение',
				command: (_event: MenuItemCommandEvent) => this.goToStep(4),
				icon: currentIndex >= 4 ? 'pi pi-check' : undefined,
			},
		];
	});

	// Список типов клиента для ToggleButton
	readonly clientTypes = [
		{ label: 'Частное лицо', value: 'private' as ClientType },
		{ label: 'Юридическое лицо', value: 'legal' as ClientType },
	];

	// Список отделов
	readonly departments = signal<Array<{ label: string; value: number }>>([]);
	readonly isLoadingDepartments = signal<boolean>(false);

	// Список пользователей для выбора ответственного
	readonly users = signal<
		Array<{
			value: number;
			label: string;
			accountId?: number | null;
			departmentId?: number | null;
		}>
	>([]);
	readonly isSearchingUsers = signal<boolean>(false);

	// Опции для типов услуг
	readonly typeServiceOptions = [
		{ value: 1, label: 'Магазин / Перекуп' },
		{ value: 3, label: 'СТО общего назначения' },
		{ value: 4, label: 'СТО агрегатная мастерская' },
		{ value: 10, label: 'Спецтехника' },
		{ value: 12, label: 'Автопарк' },
	];

	// Список последних звонков пользователя без клиента
	readonly recentCalls = signal<
		Array<{
			value: string;
			label: string;
			phoneNumber: string;
			dateCreate: string | null;
			duration: number | null;
			incoming: boolean | null;
		}>
	>([]);
	readonly isLoadingCalls = signal<boolean>(false);

	// Данные для поиска контрагентов
	readonly contractorSearchResults = signal<ContractorOutput[]>([]);
	readonly isSearchingContractors = signal<boolean>(false);

	/** Список источников регистрации (source_id) — копия общей константы (PrimeNG ожидает mutable массив) */
	readonly sourceOptions: AccountSourceOption[] = [...ACCOUNT_SOURCE_OPTIONS];

	// Проверка, можно ли перейти на следующий шаг (просто проверяем валидность текущей формы)
	get canProceed(): boolean {
		const index = this.activeIndex();
		let currentForm: FormGroup;

		if (index === 0) currentForm = this.step1Form;
		else if (index === 1) currentForm = this.step2Form;
		else if (index === 2) currentForm = this.step3Form;
		else if (index === 3) currentForm = this.step4Form;
		else if (index === 4)
			return true; // Шаг 5 (успешное завершение) всегда валиден
		else return false;

		// Проверяем, что форма валидна и не в состоянии pending (нет асинхронных операций)
		return currentForm.valid && currentForm.status !== 'PENDING';
	}

	// Состояния валидации
	readonly emailValidationState = signal<{
		isValidating: boolean;
		isValid: boolean | null;
		message: string | null;
		clientId: number | null;
		companyName: string | null;
		responsibleShortName: string | null;
		departmentTitle: string | null;
	}>({
		isValidating: false,
		isValid: null,
		message: null,
		clientId: null,
		companyName: null,
		responsibleShortName: null,
		departmentTitle: null,
	});

	readonly phoneValidationState = signal<{
		isValidating: boolean;
		isValid: boolean | null;
		message: string | null;
		contactId: number | null;
		clientId: number | null;
		companyName: string | null;
		responsibleShortName: string | null;
		departmentTitle: string | null;
	}>({
		isValidating: false,
		isValid: null,
		message: null,
		contactId: null,
		clientId: null,
		companyName: null,
		responsibleShortName: null,
		departmentTitle: null,
	});

	// Проверка, можно ли вернуться назад
	readonly canGoBack = computed(() => {
		return this.activeIndex() > 0;
	});

	// Проверка, это последний шаг
	readonly isLastStep = computed(() => {
		return this.activeIndex() === this.items().length - 2;
	});

	// Геттеры для FormControl (для использования в шаблоне)
	get phoneControl(): FormControl {
		return this.step1Form.get('phone') as FormControl;
	}

	get sourceIdControl(): FormControl {
		return this.step1Form.get('sourceId') as FormControl;
	}

	get openSiteControl(): FormControl {
		return this.step1Form.get('openSite') as FormControl;
	}

	get clientTypeControl(): FormControl {
		return this.step2Form.get('clientType') as FormControl;
	}

	get typeServiceIdsControl(): FormControl {
		return this.step2Form.get('typeServiceIds') as FormControl;
	}

	get selectedContractorControl(): FormControl {
		return this.step3Form.get('selectedContractor') as FormControl;
	}

	get responsibleIdControl(): FormControl {
		return this.step4Form.get('responsibleId') as FormControl;
	}

	get departmentIdControl(): FormControl {
		return this.step4Form.get('departmentId') as FormControl;
	}

	get companyNameControl(): FormControl {
		return this.step4Form.get('companyName') as FormControl;
	}

	constructor() {
		// Шаг 1: Контакты
		this.step1Form = this.fb.group(
			{
				contactName: [null, Validators.required], // Обязательное поле
				sourceId: [null, Validators.required], // Обязательное поле
				openSite: [true], // Чекбокс "Открыть сайт", по умолчанию включен
				email: [
					null,
					{
						validators: [Validators.email],
						asyncValidators: [this.emailAsyncValidator.bind(this)],
						updateOn: 'blur',
					},
				],
				phone: [
					null,
					{
						validators: [],
						asyncValidators: [this.phoneAsyncValidator.bind(this)],
						updateOn: 'blur',
					},
				],
			},
			{
				validators: [
					// Кастомный валидатор: хотя бы email или телефон (если нет accountId)
					(control: AbstractControl): ValidationErrors | null => {
						if (this.accountId() != null) return null;
						const email = control.get('email')?.value?.trim();
						const phone = control.get('phone')?.value?.trim();
						if (!email && !phone) {
							return { atLeastOneContact: true };
						}
						return null;
					},
				],
			},
		);

		// Шаг 2: Тип клиента
		this.step2Form = this.fb.group({
			clientType: [null, Validators.required],
			typeServiceIds: [
				[],
				(control: AbstractControl): ValidationErrors | null => {
					const value = control.value;
					if (!value || !Array.isArray(value) || value.length === 0) {
						return { atLeastOneTypeService: true };
					}
					return null;
				},
			],
		});

		// Шаг 3: Данные клиента
		this.step3Form = this.fb.group({
			contractorFirstName: [null],
			contractorLastName: [null],
			selectedContractor: [null],
		});

		// Добавляем валидатор после создания step2Form
		// Валидация будет обновляться при изменении типа клиента
		this.step2Form.get('clientType')?.valueChanges.subscribe(() => {
			this.step3Form.updateValueAndValidity();
		});

		// Добавляем кастомный валидатор для step3Form
		this.step3Form.addValidators([
			(control: AbstractControl): ValidationErrors | null => {
				const clientType = this.step2Form?.get('clientType')?.value;
				if (clientType === 'private') {
					const contractorFirstName = control.get('contractorFirstName')?.value?.trim();
					const contractorLastName = control.get('contractorLastName')?.value?.trim();
					if (!contractorFirstName || !contractorLastName) {
						return { privatePersonRequired: true };
					}
				} else if (clientType === 'legal') {
					const selectedContractor = control.get('selectedContractor')?.value;
					if (!selectedContractor) {
						return { legalPersonRequired: true };
					}
				}
				return null;
			},
		]);

		// Шаг 4: Ответственный и отделы
		this.step4Form = this.fb.group({
			responsibleId: [null, Validators.required],
			departmentId: [null, Validators.required],
			companyName: ['', Validators.required], // Название компании (обязательное поле)
		});

		// Инициализация ответственного будет происходить после загрузки пользователей
		// на основе совпадения accountId

		// Синхронизация всех форм с _formData (getRawValue — чтобы учитывать disabled email/phone при accountId)
		this.step1Form.valueChanges.subscribe(() => {
			const value = this.step1Form.getRawValue();
			this._formData.update(data => ({
				...data,
				contactName: value.contactName,
				sourceId: value.sourceId,
				email: value.email,
				phone: value.phone,
				openSite: value.openSite ?? true,
			}));
		});

		this.step2Form.valueChanges.subscribe(value => {
			this._formData.update(data => ({
				...data,
				clientType: value.clientType,
				typeServiceIds: value.typeServiceIds || [],
			}));
			// При изменении типа клиента очищаем поля шага 3 и обновляем валидацию
			if (value.clientType) {
				this.step3Form.patchValue(
					{
						contractorFirstName: null,
						contractorLastName: null,
						selectedContractor: null,
					},
					{ emitEvent: false },
				);
				// Обновляем валидацию шага 3
				this.step3Form.updateValueAndValidity();
			}
		});

		this.step3Form.valueChanges.subscribe(value => {
			this._formData.update(data => ({
				...data,
				contractorFirstName: value.contractorFirstName,
				contractorLastName: value.contractorLastName,
				selectedContractor: value.selectedContractor,
			}));

			// Автоматически заполняем companyName на основе данных
			this.updateCompanyName();
		});

		// Также обновляем companyName при изменении типа клиента
		this.step2Form.get('clientType')?.valueChanges.subscribe(() => {
			this.updateCompanyName();
		});

		this.step4Form.valueChanges.subscribe(value => {
			this._formData.update(data => ({
				...data,
				responsibleId: value.responsibleId,
				departmentId: value.departmentId,
				companyName: value.companyName || '',
			}));
		});

		// Подписка на изменение ответственного для автозаполнения подразделения
		this.step4Form
			.get('responsibleId')
			?.valueChanges.subscribe((responsibleId: number | null) => {
				if (responsibleId) {
					const selectedUser = this.users().find(u => u.value === responsibleId);
					if (selectedUser?.departmentId) {
						// Используем patchValue с emitEvent: false, чтобы не вызвать бесконечный цикл
						this.step4Form.patchValue(
							{
								departmentId: selectedUser.departmentId,
							},
							{ emitEvent: false },
						);
					}
				}
			});

		// Загрузка списка пользователей для выбора ответственного
		this.loadUsers();
		// Загрузка списка отделов
		this.loadDepartments();
		// Загрузка последних звонков пользователя
		this.loadRecentCalls();

		// Применение initialData к формам при передаче снаружи (например, из формы лида)
		effect(() => {
			const data = this.initialData();
			if (!data || typeof data !== 'object') return;
			const hasAccountId = data.accountId != null;
			if (hasAccountId) this.accountId.set(data.accountId ?? null);
			else this.accountId.set(null);
			if ('email' in data || 'phone' in data || 'contactName' in data || 'sourceId' in data || 'openSite' in data) {
				this.step1Form.patchValue(
					{
						...(data.email !== undefined && { email: data.email ?? null }),
						...(data.phone !== undefined && { phone: data.phone != null ? String(data.phone) : null }),
						...(data.contactName !== undefined && { contactName: data.contactName ?? null }),
						...(data.sourceId !== undefined && { sourceId: data.sourceId ?? null }),
						...(data.openSite !== undefined && { openSite: data.openSite ?? true }),
					},
					{ emitEvent: false },
				);
			}
			this.updateEmailPhoneState();
			if ('clientType' in data || 'typeServiceIds' in data) {
				this.step2Form.patchValue(
					{
						...(data.clientType !== undefined && { clientType: data.clientType ?? null }),
						...(data.typeServiceIds !== undefined && { typeServiceIds: data.typeServiceIds ?? [] }),
					},
					{ emitEvent: false },
				);
			}
			if ('contractorFirstName' in data || 'contractorLastName' in data || 'selectedContractor' in data) {
				this.step3Form.patchValue(
					{
						...(data.contractorFirstName !== undefined && { contractorFirstName: data.contractorFirstName ?? null }),
						...(data.contractorLastName !== undefined && { contractorLastName: data.contractorLastName ?? null }),
						...(data.selectedContractor !== undefined && { selectedContractor: data.selectedContractor ?? null }),
					},
					{ emitEvent: false },
				);
			}
			if ('responsibleId' in data || 'departmentId' in data || 'companyName' in data) {
				this.step4Form.patchValue(
					{
						...(data.responsibleId !== undefined && { responsibleId: data.responsibleId ?? null }),
						...(data.departmentId !== undefined && { departmentId: data.departmentId ?? null }),
						...(data.companyName !== undefined && { companyName: data.companyName ?? '' }),
					},
					{ emitEvent: false },
				);
			}
		});
	}

	/**
	 * При accountId заполнен — отключаем email/phone и снимаем валидацию email (и async).
	 * Иначе — включаем контролы и восстанавливаем валидаторы.
	 */
	private updateEmailPhoneState(): void {
		const emailControl = this.step1Form.get('email');
		const phoneControl = this.step1Form.get('phone');
		if (!emailControl || !phoneControl) return;
		const hasAccount = this.accountId() != null;
		if (hasAccount) {
			emailControl.disable({ emitEvent: false });
			phoneControl.disable({ emitEvent: false });
			emailControl.clearValidators();
			emailControl.clearAsyncValidators();
			phoneControl.clearValidators();
			phoneControl.clearAsyncValidators();
		} else {
			emailControl.enable({ emitEvent: false });
			phoneControl.enable({ emitEvent: false });
			emailControl.setValidators([Validators.email]);
			emailControl.setAsyncValidators([this.emailAsyncValidator.bind(this)]);
			phoneControl.setAsyncValidators([this.phoneAsyncValidator.bind(this)]);
		}
		emailControl.updateValueAndValidity({ emitEvent: false });
		phoneControl.updateValueAndValidity({ emitEvent: false });
		this.step1Form.updateValueAndValidity({ emitEvent: false });
	}

	/**
	 * Загрузка списка пользователей для выбора ответственного
	 */
	private async loadUsers(): Promise<void> {
		this.isSearchingUsers.set(true);
		try {
			const result = await firstValueFrom(
				this.apollo.query<{
					users?: Array<{
						id: number;
						name?: string | null;
						secondName?: string | null;
						lastName?: string | null;
						fullName?: string | null;
						accountId?: number | null;
						departmentId?: number | null;
						department?: {
							id: number;
							title?: string | null;
						} | null;
					}>;
				}>({
					query: SEARCH_USERS,
					variables: {
						filter: {
							active: true,
							roleIds: [34, 35, 36],
						},
					},
					fetchPolicy: 'network-only',
				}),
			);

			const users = result.data?.users || [];
			const currentAccountId = this.userStore.user()?.accountId;

			const mappedUsers = users
				.map(user => {
					// Используем fullName из бэкенда (lastName, name, secondName)
					const label =
						user.fullName ||
						[user.lastName, user.name, user.secondName]
							.filter(Boolean)
							.join(' ')
							.trim() ||
						`ID: ${user.id}`;
					return {
						value: user.id,
						label: label,
						accountId: user.accountId || null,
						departmentId: user.departmentId || user.department?.id || null,
					};
				})
				.sort((a, b) => a.label.localeCompare(b.label, 'ru'));

			this.users.set(mappedUsers);

			// Устанавливаем по умолчанию пользователя с совпадающим accountId
			if (currentAccountId) {
				const matchingUser = mappedUsers.find(u => u.accountId === currentAccountId);
				if (matchingUser && !this.step4Form.get('responsibleId')?.value) {
					this.step4Form.patchValue({
						responsibleId: matchingUser.value,
					});
					this._formData.update(data => ({
						...data,
						responsibleId: matchingUser.value,
					}));
					// Автоматически заполняем departmentId из выбранного пользователя
					if (matchingUser.departmentId) {
						this.step4Form.patchValue(
							{
								departmentId: matchingUser.departmentId,
							},
							{ emitEvent: false },
						);
					}
				}
			}
		} catch {
			// Ошибка при загрузке пользователей
			this.users.set([]);
		} finally {
			this.isSearchingUsers.set(false);
		}
	}

	/**
	 * Переход на конкретный шаг (для клика по stepper)
	 */
	goToStep(index: number): void {
		// Разрешаем переход на любой шаг
		if (index >= 0 && index < this.items().length) {
			this.activeIndex.set(index);
			// При переходе на шаг 4 автоматически заполняем companyName
			if (index === 3) {
				this.updateCompanyName();
			}
		}
	}

	/**
	 * Переход на следующий шаг
	 */
	next(): void {
		if (!this.canProceed) return;

		const currentIndex = this.activeIndex();
		if (currentIndex < this.items().length - 1) {
			const nextIndex = currentIndex + 1;
			this.activeIndex.set(nextIndex);
			// При переходе на шаг 4 автоматически заполняем companyName
			if (nextIndex === 3) {
				this.updateCompanyName();
			}
		}
	}

	/**
	 * Переход на предыдущий шаг
	 */
	prev(): void {
		if (!this.canGoBack()) return;

		const currentIndex = this.activeIndex();
		if (currentIndex > 0) {
			this.activeIndex.set(currentIndex - 1);
		}
	}

	/**
	 * Поиск контрагентов по ИНН или названию (для p-autocomplete)
	 */
	async searchContractors(event: { query: string }): Promise<void> {
		const query = (event.query || '').trim();

		// Минимум 5 символов для поиска
		if (query.length < 5) {
			this.contractorSearchResults.set([]);
			return;
		}

		this.isSearchingContractors.set(true);
		try {
			const result = await firstValueFrom(
				this.apollo.query<{
					searchContractors: ContractorOutput[];
				}>({
					query: SEARCH_CONTRACTORS,
					variables: {
						filter: {
							searchQuery: query,
							dadata: true,
							limit: 10,
						},
					},
					fetchPolicy: 'network-only',
				}),
			);

			const contractors = result.data.searchContractors || [];
			this.contractorSearchResults.set(contractors);
		} catch {
			// Ошибка при поиске контрагентов
			this.contractorSearchResults.set([]);
		} finally {
			this.isSearchingContractors.set(false);
		}
	}

	/**
	 * Обработчик открытия селекта контрагентов
	 */
	onContractorShow(): void {
		// При открытии, если есть выбранный контрагент, добавляем его в опции
		const selectedContractor = this.step3Form.get('selectedContractor')?.value;
		if (selectedContractor) {
			const currentResults = this.contractorSearchResults();
			const exists = currentResults.some(c => c.id === selectedContractor.id);
			if (!exists) {
				this.contractorSearchResults.set([selectedContractor, ...currentResults]);
			}
		}
	}

	/**
	 * Обработка выбора контрагента (для p-autocomplete)
	 */
	onContractorSelect(event: { originalEvent: Event; value: ContractorOutput }): void {
		const contractor = event.value;
		if (!contractor) {
			this.step3Form.patchValue({ selectedContractor: null });
			return;
		}
		this.step3Form.patchValue({ selectedContractor: contractor });
	}

	/**
	 * Обработка очистки контрагента
	 */
	onContractorClear(): void {
		this.step3Form.patchValue({ selectedContractor: null });
		this.contractorSearchResults.set([]);
	}

	/**
	 * Получение метки для отображения контрагента (для p-autocomplete)
	 */
	getContractorDisplay(contractor: ContractorOutput | null): string {
		if (!contractor) return '';
		return contractor.title || contractor.fullName || contractor.inn || '';
	}

	/** trackBy для списка связанных клиентов контрагента */
	linkedClientTrackById(_index: number, lc: { id: number }): number {
		return lc.id;
	}

	/**
	 * Async validator для email
	 */
	private emailAsyncValidator(control: AbstractControl): Promise<ValidationErrors | null> {
		return this.validateEmailControl(control.value).then(result => {
			if (result) {
				return { emailExists: result };
			}
			return null;
		});
	}

	/**
	 * Async validator для phone
	 */
	private phoneAsyncValidator(control: AbstractControl): Promise<ValidationErrors | null> {
		return this.validatePhoneControl(control.value).then(result => {
			if (result) {
				return { phoneExists: result };
			}
			return null;
		});
	}

	/**
	 * Валидация email control
	 */
	private async validateEmailControl(emailValue: string | null): Promise<{
		message: string;
		clientId: number | null;
		companyName: string | null;
		responsibleShortName: string | null;
		departmentTitle: string | null;
	} | null> {
		const trimmedEmail = emailValue?.trim();
		if (!trimmedEmail) {
			this.emailValidationState.set({
				isValidating: false,
				isValid: null,
				message: null,
				clientId: null,
				companyName: null,
				responsibleShortName: null,
				departmentTitle: null,
			});
			return null;
		}

		// Базовая валидация формата email
		const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
		if (!emailRegex.test(trimmedEmail)) {
			this.emailValidationState.set({
				isValidating: false,
				isValid: false,
				message: 'Неверный формат email',
				clientId: null,
				companyName: null,
				responsibleShortName: null,
				departmentTitle: null,
			});
			return null;
		}

		this.emailValidationState.set({
			isValidating: true,
			isValid: null,
			message: null,
			clientId: null,
			companyName: null,
			responsibleShortName: null,
			departmentTitle: null,
		});

		try {
			const result = await firstValueFrom(
				this.apollo.query<{
					accounts?: Array<{
						id: number;
						email?: string | null;
						client?: {
							id: number;
							company?: { name?: string | null } | null;
							responsible?: { shortName?: string | null } | null;
							department?: { title?: string | null } | null;
						} | null;
					}>;
				}>({
					query: gql`
						query CheckEmailExists($filter: AccountFilterInput!) {
							accounts(filter: $filter) {
								id
								email
								client {
									id
									company {
										name
									}
									responsible {
										shortName
									}
									department {
										title
									}
								}
							}
						}
					`,
					variables: {
						filter: {
							emailExact: trimmedEmail,
						},
					},
					fetchPolicy: 'network-only',
				}),
			);

			const accounts = result.data?.accounts || [];
			if (accounts.length > 0) {
				const account = accounts[0];
				const client = account.client;
				const clientId = client?.id ?? null;
				const companyName = client?.company?.name ?? null;
				const responsibleShortName = client?.responsible?.shortName ?? null;
				const departmentTitle = client?.department?.title ?? null;
				this.emailValidationState.set({
					isValidating: false,
					isValid: false,
					message: 'Email уже используется',
					clientId: clientId,
					companyName,
					responsibleShortName,
					departmentTitle,
				});
				return {
					message: 'Email уже используется',
					clientId,
					companyName,
					responsibleShortName,
					departmentTitle,
				};
			} else {
				this.emailValidationState.set({
					isValidating: false,
					isValid: true,
					message: null,
					clientId: null,
					companyName: null,
					responsibleShortName: null,
					departmentTitle: null,
				});
				return null;
			}
		} catch {
			// Ошибка при проверке email
			this.emailValidationState.set({
				isValidating: false,
				isValid: null,
				message: 'Ошибка при проверке email',
				clientId: null,
				companyName: null,
				responsibleShortName: null,
				departmentTitle: null,
			});
			return null;
		}
	}

	/**
	 * Валидация phone control
	 */
	private async validatePhoneControl(phoneValue: string | null): Promise<{
		message: string;
		contactId: number | null;
		clientId: number | null;
		companyName: string | null;
		responsibleShortName: string | null;
		departmentTitle: string | null;
	} | null> {
		const trimmedPhone = phoneValue?.trim();
		if (!trimmedPhone) {
			this.phoneValidationState.set({
				isValidating: false,
				isValid: null,
				message: null,
				contactId: null,
				clientId: null,
				companyName: null,
				responsibleShortName: null,
				departmentTitle: null,
			});
			return null;
		}

		// Очищаем телефон от форматирования (оставляем только цифры)
		let cleanPhone = trimmedPhone.replace(/\D/g, '');

		// Если номер начинается с 8, заменяем на 7
		if (cleanPhone.startsWith('8')) {
			cleanPhone = '7' + cleanPhone.substring(1);
		}

		// Если номер не начинается с 7, добавляем 7 в начало
		if (!cleanPhone.startsWith('7')) {
			cleanPhone = '7' + cleanPhone;
		}

		// Проверка длины: должно быть 11 цифр (7 + 10 цифр номера)
		if (cleanPhone.length !== 11) {
			this.phoneValidationState.set({
				isValidating: false,
				isValid: false,
				message: 'Неверный формат телефона',
				contactId: null,
				clientId: null,
				companyName: null,
				responsibleShortName: null,
				departmentTitle: null,
			});
			return null;
		}

		this.phoneValidationState.set({
			isValidating: true,
			isValid: null,
			message: null,
			contactId: null,
			clientId: null,
			companyName: null,
			responsibleShortName: null,
			departmentTitle: null,
		});

		try {
			const result = await firstValueFrom(
				this.apollo.query<{
					contacts?: Array<{
						id: number;
						phones?: Array<{ phoneNumber?: string | null }>;
						client?: {
							id: number;
							company?: { name?: string | null } | null;
							responsible?: { shortName?: string | null } | null;
							department?: { title?: string | null } | null;
						} | null;
					}>;
				}>({
					query: gql`
						query CheckPhoneExists($ids: [Int!], $filter: ContactFilterInput) {
							contacts(ids: $ids, filter: $filter) {
								id
								phones {
									phoneNumber
								}
								client {
									id
									company {
										name
									}
									responsible {
										shortName
									}
									department {
										title
									}
								}
							}
						}
					`,
					variables: {
						filter: {
							phone: cleanPhone,
						},
					},
					fetchPolicy: 'network-only',
				}),
			);

			const contacts = result.data?.contacts || [];
			if (contacts.length > 0) {
				const contact = contacts[0];
				const contactId = contact.id;
				const client = contact.client;
				const clientId = client?.id ?? null;
				const companyName = client?.company?.name ?? null;
				const responsibleShortName = client?.responsible?.shortName ?? null;
				const departmentTitle = client?.department?.title ?? null;
				this.phoneValidationState.set({
					isValidating: false,
					isValid: false,
					message: 'Телефон уже используется',
					contactId,
					clientId,
					companyName,
					responsibleShortName,
					departmentTitle,
				});
				return {
					message: 'Телефон уже используется',
					contactId,
					clientId,
					companyName,
					responsibleShortName,
					departmentTitle,
				};
			} else {
				this.phoneValidationState.set({
					isValidating: false,
					isValid: true,
					message: null,
					contactId: null,
					clientId: null,
					companyName: null,
					responsibleShortName: null,
					departmentTitle: null,
				});
				return null;
			}
		} catch {
			// Ошибка при проверке телефона
			this.phoneValidationState.set({
				isValidating: false,
				isValid: null,
				message: 'Ошибка при проверке телефона',
				contactId: null,
				clientId: null,
				companyName: null,
				responsibleShortName: null,
				departmentTitle: null,
			});
			return null;
		}
	}

	/**
	 * Обработка изменения отдела (через форму)
	 */
	onDepartmentChange(value: number | null): void {
		this.step4Form.patchValue({
			departmentId: value,
		});
	}

	/**
	 * Загрузка списка отделов
	 */
	private async loadDepartments(): Promise<void> {
		this.isLoadingDepartments.set(true);
		try {
			const result = await firstValueFrom(
				this.apollo.query<DepartmentsResponse>({
					query: GET_DEPARTMENTS_QUERY,
					fetchPolicy: 'cache-first',
				}),
			);

			const departments = result.data?.departments || [];
			this.departments.set(
				departments
					.map(dept => ({
						value: dept.id,
						label: dept.title || '',
					}))
					.sort((a, b) => a.label.localeCompare(b.label, 'ru')),
			);
		} catch {
			// Ошибка при загрузке отделов
			this.departments.set([]);
		} finally {
			this.isLoadingDepartments.set(false);
		}
	}

	/**
	 * Загрузка последних 10 звонков пользователя без клиента
	 */
	private async loadRecentCalls(): Promise<void> {
		this.isLoadingCalls.set(true);
		try {
			const result = await firstValueFrom(
				this.apollo.query<{
					myRecentCallsWithoutClient: Array<{
						id: string;
						phoneNumber?: string | null;
						dateCreate?: string | null;
						duration?: number | null;
						incoming?: boolean | null;
					}>;
				}>({
					query: gql`
						query MyRecentCallsWithoutClient {
							myRecentCallsWithoutClient {
								id
								phoneNumber
								dateCreate
								duration
								incoming
							}
						}
					`,
					fetchPolicy: 'network-only',
				}),
			);

			const calls = result.data?.myRecentCallsWithoutClient || [];
			const phoneFormatPipe = new PhoneFormatPipe();
			const mappedCalls = calls.map(call => {
				const duration = call.duration || null;
				const phone = call.phoneNumber || '';
				const incoming = call.incoming ?? null;
				const dateCreate = call.dateCreate || null;

				const durationFormatted = duration
					? `${Math.floor(duration / 60)}:${String(duration % 60).padStart(2, '0')}`
					: '0:00';

				const incomingIcon = incoming === true ? '↓' : incoming === false ? '↑' : '';
				// Форматируем телефон через pipe
				const formattedPhone = phoneFormatPipe.transform(phone);
				// Label будет содержать все данные, дата будет форматироваться в шаблоне через pipe
				const label = `${incomingIcon ? incomingIcon + ' ' : ''}${durationFormatted} | ${formattedPhone}`;

				const mapped = {
					value: String(call.id),
					label,
					phoneNumber: phone,
					dateCreate: dateCreate as string | null,
					duration,
					incoming,
				};
				return mapped;
			});
			this.recentCalls.set(mappedCalls);
		} catch {
			// Ошибка при загрузке звонков
			this.recentCalls.set([]);
		} finally {
			this.isLoadingCalls.set(false);
		}
	}

	/**
	 * Преобразование строки даты в Date объект для использования в шаблоне
	 */
	getDate(dateString: string | null): Date | null {
		if (!dateString) return null;
		const date = new Date(dateString);
		return isNaN(date.getTime()) ? null : date;
	}

	/**
	 * Форматирование длительности звонка
	 */
	getDurationFormatted(duration: number | null): string {
		if (!duration) return '0:00';
		return `${Math.floor(duration / 60)}:${String(duration % 60).padStart(2, '0')}`;
	}

	/**
	 * Обработка выбора звонка
	 */
	onCallSelect(event: { value?: string } | string): void {
		const callId = typeof event === 'string' ? event : event?.value;
		if (!callId) return;

		const selectedCall = this.recentCalls().find(
			(call: {
				value: string;
				label: string;
				phoneNumber: string;
				dateCreate: string | null;
				duration: number | null;
				incoming: boolean | null;
			}) => call.value === callId,
		);
		if (selectedCall?.phoneNumber) {
			const normalizedPhone = this.normalizePhoneForMask(selectedCall.phoneNumber);
			const phoneControl = this.step1Form.get('phone');
			if (phoneControl) {
				phoneControl.setValue(normalizedPhone);
				phoneControl.markAsTouched();
				phoneControl.markAsDirty();
				phoneControl.updateValueAndValidity();
			}
		}
	}

	/**
	 * Автоматически обновляет название компании на основе данных формы
	 */
	private updateCompanyName(): void {
		const formData = this._formData();
		let companyName = '';

		if (formData.clientType === 'private') {
			// Для частного лица: "ЧЛ " + фамилия + " " + имя
			if (formData.contractorLastName && formData.contractorFirstName) {
				companyName = `ЧЛ ${formData.contractorLastName} ${formData.contractorFirstName}`;
			}
		} else if (formData.clientType === 'legal' && formData.selectedContractor) {
			// Для юридического лица: используем title из SearchContractors
			companyName =
				formData.selectedContractor.title || formData.selectedContractor.fullName || '';
		}

		// Обновляем поле companyName в step4Form и _formData
		if (companyName) {
			this.step4Form.patchValue({ companyName }, { emitEvent: false });
			this._formData.update(data => ({
				...data,
				companyName: companyName,
			}));
		}
	}

	/**
	 * Форматирует номер телефона для отправки на бэкенд: добавляет "7" к 10 цифрам
	 * Бэкенд ожидает номер в формате 7XXXXXXXXXX (11 цифр, начинается с 7)
	 */
	private formatPhoneForBackend(phone: string | null | undefined): string | null {
		if (!phone) {
			return null;
		}

		// Удаляем все нецифровые символы
		const digits = phone.replace(/\D/g, '');

		// Если номер начинается с 8, заменяем на 7
		let cleanDigits = digits;
		if (digits.length === 11 && digits.startsWith('8')) {
			cleanDigits = '7' + digits.substring(1);
		}

		// Если номер не начинается с 7, добавляем 7 в начало
		if (!cleanDigits.startsWith('7')) {
			// Если 10 цифр, добавляем 7
			if (cleanDigits.length === 10) {
				cleanDigits = '7' + cleanDigits;
			} else {
				// В остальных случаях возвращаем null (некорректный формат)
				return null;
			}
		}

		// Проверяем, что итоговый номер состоит из 11 цифр и начинается с 7
		if (cleanDigits.length === 11 && cleanDigits.startsWith('7')) {
			return cleanDigits;
		}

		return null;
	}

	/**
	 * Нормализация номера телефона для маски +7 (999) 999-99-99
	 * Возвращает 10 цифр без семерки (как ожидает p-inputMask)
	 */
	private normalizePhoneForMask(phone: string): string {
		if (!phone) return '';

		// Убираем все нецифровые символы
		const digits = phone.replace(/\D/g, '');

		// Если номер начинается с 8, заменяем на 7
		let cleanPhone = digits.startsWith('8') ? '7' + digits.slice(1) : digits;

		// Если номер не начинается с 7, добавляем 7
		if (!cleanPhone.startsWith('7')) {
			cleanPhone = '7' + cleanPhone;
		}

		// Если номер длиннее 11 цифр, берем первые 11
		if (cleanPhone.length > 11) {
			cleanPhone = cleanPhone.slice(0, 11);
		}

		// Возвращаем только 10 цифр без семерки (как ожидает маска)
		// Маска +7 (999) 999-99-99 ожидает 10 цифр после +7
		if (cleanPhone.length === 11 && cleanPhone.startsWith('7')) {
			return cleanPhone.slice(1); // Убираем первую 7, оставляем 10 цифр
		}

		// Если уже 10 цифр, возвращаем как есть
		if (cleanPhone.length === 10) {
			return cleanPhone;
		}

		// Если меньше 10 цифр, возвращаем пустую строку (некорректный номер)
		if (cleanPhone.length < 10) {
			return '';
		}

		return '';
	}

	/**
	 * Завершение создания клиента
	 */
	async finish(): Promise<void> {
		if (!this.canProceed) return;

		const formData = this._formData();

		// Форматируем телефон: добавляем "7" к 10 цифрам
		const formattedPhone = formData.phone ? this.formatPhoneForBackend(formData.phone) : null;

		// Формируем данные для mutation
		const input = {
			accountId: this.accountId(),
			// Шаг 1: Контакты
			email: formData.email,
			phone: formattedPhone,
			contactName: formData.contactName,
			sourceId: formData.sourceId,
			openSite: formData.openSite ?? true,
			// Шаг 2: Тип клиента
			clientType: formData.clientType,
			typeServiceIds: formData.typeServiceIds,
			// Шаг 3: Данные клиента
			contractorFirstName: formData.contractorFirstName,
			contractorLastName: formData.contractorLastName,
			selectedContractor: formData.selectedContractor
				? {
						id: formData.selectedContractor.id ?? undefined,
						title: formData.selectedContractor.title ?? undefined,
						inn: formData.selectedContractor.inn ?? undefined,
						kpp: formData.selectedContractor.kpp ?? undefined,
						fullName: formData.selectedContractor.fullName ?? undefined,
						address: formData.selectedContractor.address ?? undefined,
						typeId:
							formData.selectedContractor.type?.id ??
							formData.selectedContractor.typeId ??
							undefined,
					}
				: null,
			// Шаг 4: Ответственный и отделы
			responsibleId: formData.responsibleId,
			departmentId: formData.departmentId,
			companyName: formData.companyName,
		};
		try {
			const result = await firstValueFrom(
				this.apollo.mutate<{ companyWizardCreate: { id: number } }>({
					mutation: gql`
						mutation CompanyWizardCreate($input: CompanyWizardCreateInput!) {
							companyWizardCreate(input: $input) {
								id
								clients {
									id
								}
							}
						}
					`,
					variables: { input },
				}),
			);

			// Сохраняем ID созданной компании
			if (result.data?.companyWizardCreate?.id) {
				this._createdCompanyId.set(result.data.companyWizardCreate.id);
			}

			// Переходим на шаг 5 (успешное завершение)
			this.activeIndex.set(4);
		} catch (error) {
			// Ошибка при отправке данных
			alert('Ошибка при отправке данных.');
			throw error;
		}
	}
}
