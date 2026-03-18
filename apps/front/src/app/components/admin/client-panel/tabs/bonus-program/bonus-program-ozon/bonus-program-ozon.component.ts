import {
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	computed,
	inject,
	Input,
	OnChanges,
	OnInit,
	signal,
	SimpleChanges,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
	AbstractControl,
	FormArray,
	FormBuilder,
	FormGroup,
	ReactiveFormsModule,
	Validators,
} from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { MultiSelectModule } from 'primeng/multiselect';
import { InputTextModule } from 'primeng/inputtext';
import { CheckboxModule } from 'primeng/checkbox';
import { TableModule } from 'primeng/table';
import { TooltipModule } from 'primeng/tooltip';
import { ControlWrapComponent } from '@ui/components/form-control-wrap/control-wrap/control-wrap.component';
import { BrandRewardsComponent } from '../brand-rewards/brand-rewards.component';
import { Apollo } from 'apollo-angular';
import {
	CREATE_OZON,
	CreateOzonResponse,
	CreateOzonVariables,
	DELETE_OZON,
	DeleteOzonResponse,
	DeleteOzonVariables,
	GET_CLIENT_CONTACTS,
	GET_COMPANY_CONTACTS,
	GET_DEPARTMENTS,
	GET_OZONS,
	GetClientContactsResponse,
	GetClientContactsVariables,
	GetCompanyContactsResponse,
	GetCompanyContactsVariables,
	GetDepartmentsResponse,
	GetOzonsResponse,
	GetOzonsVariables,
} from '../bonus-program.graphql';
import {
	DepartmentOutput,
	OzonCreateInput,
	OzonOutput,
} from '../../../../../../../../../common/back-gql/graphql';
import { catchError, forkJoin, map, Observable, of, Subscription, switchMap } from 'rxjs';
import {
	CREATE_OZON_BONUS,
	CreateOzonBonusResponse,
	CreateOzonBonusVariables,
} from './ozon-bonus-history.graphql';
import {
	GET_OZON_HISTORY,
	GetOzonHistoryResponse,
	GetOzonHistoryVariables,
} from './ozon-bonus-history.graphql';
import { NotificationToastService } from '@shared/services/notification-toast.service';
import { LoggerService } from '../../../../../../core/services/logger.service';
import { DEFAULT_BRAND_RATES, DEFAULT_RATE } from '../bonus-program-defaults';

interface BrandRewardForm {
	/** ID из OzonBrandRateOutput (GraphQL ID); при создании может быть null */
	id: string | null;
	brandId: number | null;
	percent: number | null;
}

interface ParticipantForm {
	/** ID участника Ozon (BonusPerson), в API — Int */
	ozonId: number | null;
	contactPersonId: number | null;
	phoneId: number | null;
	points: number | null;
	contactName: string;
	phone: string;
	approved: boolean;
	departments: number[];
	rewards: BrandRewardForm[];
}

type SaveResult =
	| { success: true; index: number; type: 'update'; ozon: OzonOutput }
	| { success: true; index: number; type: 'create'; ozon: OzonOutput }
	| { success: false; index: number; type: 'update' | 'create'; error?: unknown };

type ViewMode = 'participants' | 'history';

interface BonusHistoryRecord {
	id: number;
	name: string;
	user: string;
	type: string;
	subtype: string;
	date: Date;
	points: number;
}

@Component({
	selector: 'ets-bonus-program-ozon',
	standalone: true,
	imports: [
		CommonModule,
		ReactiveFormsModule,
		ButtonModule,
		SelectModule,
		MultiSelectModule,
		InputTextModule,
		CheckboxModule,
		TableModule,
		TooltipModule,
		ControlWrapComponent,
		BrandRewardsComponent,
	],
	templateUrl: './bonus-program-ozon.component.html',
	styleUrls: ['./bonus-program-ozon.component.css'],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BonusProgramOzonComponent implements OnInit, OnChanges {
	private readonly fb = new FormBuilder();
	private readonly apollo = inject(Apollo);
	private readonly notificationService = inject(NotificationToastService);
	private readonly logger = inject(LoggerService);
	private readonly cdr = inject(ChangeDetectorRef);

	@Input() companyId: number | null = null;
	@Input() clientId: number | null = null;
	@Input() canEdit = true;

	private previousCompanyId: number | null = null;
	private previousClientId: number | null = null;

	form: FormGroup = this.fb.group({
		participants: this.fb.array<FormGroup>([]),
	});

	// Начальные значения формы для отслеживания изменений
	private initialFormValue: Record<string, unknown> = {};

	// value = rate для API (в БД rate 10 = 1%)
	percentOptions = [
		{ label: '0.5%', value: 5 },
		{ label: '1%', value: 10 },
		{ label: '1.5%', value: 15 },
		{ label: '2%', value: 20 },
		{ label: '3%', value: 30 },
	];

	get participantsArray(): FormArray {
		return this.form.get('participants') as FormArray;
	}

	// Определяем, есть ли хотя бы один существующий участник (с ozonId)
	hasExistingParticipants = computed(() => {
		const participants = this.participantsArray;
		return participants.controls.some(control => {
			const group = control as FormGroup;
			const ozonId = group.get('ozonId')?.value;
			return ozonId !== null && ozonId !== undefined;
		});
	});

	// Текст кнопки: "Сохранить" если есть существующие участники, "Добавить" если все новые
	saveButtonLabel = computed(() => {
		return this.hasExistingParticipants() ? 'Сохранить' : 'Добавить';
	});

	// Контакты клиента
	clientContacts = signal<
		Array<{
			id: number;
			name: string | null;
			secondName: string | null;
			lastName: string | null;
			enabled: boolean;
			displayName: string;
			phones: Array<{
				id: number;
				phoneNumber: string;
				ext: string | null;
			}>;
		}>
	>([]);

	// Подразделения
	departments = signal<
		Array<{
			id: number;
			title: string | null;
		}>
	>([]);

	constructor() {
		// Загружаем подразделения
		this.loadDepartments();
	}

	// --- Обработчики для истории баллов ---

	openHistory(participantIndex: number): void {
		// Определяем выбранного участника и его bonusPersonId (ozonId)
		const group = this.participantsArray.at(participantIndex) as FormGroup | null;
		const ozonId = group?.get('ozonId')?.value;

		this.logger.info('[BonusProgramOzon] Открытие истории баллов', {
			participantIndex,
			bonusPersonId: ozonId ?? null,
		});

		this.selectedHistoryParticipantIndex.set(participantIndex);

		if (ozonId == null || ozonId === undefined) {
			// Если участник еще не сохранен, истории нет
			this.bonusHistory.set([]);
			this.viewMode.set('history');
			return;
		}

		this.apollo
			.query<GetOzonHistoryResponse, GetOzonHistoryVariables>({
				query: GET_OZON_HISTORY,
				variables: { id: ozonId },
				fetchPolicy: 'network-only',
			})
			.subscribe({
				next: result => {
					const history = result.data.ozon?.bonusHistory ?? [];

					this.logger.info('[BonusProgramOzon] Загружена история баллов', {
						records: history.length,
						bonusPersonId: ozonId,
					});

					this.bonusHistory.set(
						history.map(item => ({
							id: Number(item.id),
							name: item.title,
							user: item.userName ?? '—',
							// меняем местами тип и подтип
							type: item.subtype ?? '',
							subtype: item.type ?? '',
							date: new Date(item.date),
							points: item.points,
						})),
					);

					this.viewMode.set('history');
					this.cdr.markForCheck();
				},
				error: error => {
					this.logger.error('[BonusProgramOzon] Ошибка загрузки истории баллов', error);
					this.bonusHistory.set([]);
					this.viewMode.set('history');
					this.cdr.markForCheck();
				},
			});
	}

	backToParticipants(): void {
		this.viewMode.set('participants');
	}

	toggleAddHistoryForm(): void {
		this.historyFormVisible.set(!this.historyFormVisible());
		if (this.historyFormVisible()) {
			this.historyForm.reset({
				points: null,
				reason: '',
				notifyBySms: false,
			});
		}
	}

	cancelHistoryForm(): void {
		this.historyFormVisible.set(false);
	}

	saveHistoryRecord(): void {
		if (this.historyForm.invalid) {
			this.historyForm.markAllAsTouched();
			return;
		}

		const formValue = this.historyForm.value;
		const participantIndex = this.selectedHistoryParticipantIndex();
		if (participantIndex === null) {
			return;
		}

		const group = this.participantsArray.at(participantIndex) as FormGroup | null;
		const ozonId = (group?.get('ozonId')?.value as number | null) ?? null;
		if (ozonId == null || ozonId === undefined) {
			// участник ещё не сохранён, нет bonusPersonId
			return;
		}

		this.apollo
			.mutate<CreateOzonBonusResponse, CreateOzonBonusVariables>({
				mutation: CREATE_OZON_BONUS,
				variables: {
					bonusPersonId: ozonId,
					points: formValue.points ?? 0,
					reason: formValue.reason || 'Пополнение баллов',
					notifyBySms: formValue.notifyBySms ?? false,
				},
			})
			.subscribe({
				next: () => {
					// после успешного сохранения перезагружаем историю с бэка
					this.openHistory(participantIndex);
					this.historyFormVisible.set(false);
				},
				error: error => {
					this.logger.error(
						'[BonusProgramOzon] Ошибка создания бонусной операции',
						error,
					);
				},
			});
	}

	// --- Режим просмотра: участники / история ---
	viewMode = signal<ViewMode>('participants');
	selectedHistoryParticipantIndex = signal<number | null>(null);

	// История баллов (пока локальная, можно будет заменить данными с бэка)
	bonusHistory = signal<BonusHistoryRecord[]>([]);

	// Форма добавления записи в историю
	historyForm: FormGroup = this.fb.group({
		points: [null, Validators.required],
		reason: ['', Validators.required],
		notifyBySms: [false],
	});

	pointsOptions = [
		{ label: '100', value: 100 },
		{ label: '200', value: 200 },
		{ label: '500', value: 500 },
		{ label: '1000', value: 1000 },
	];

	historyFormVisible = signal(false);

	totalPoints = computed(() =>
		this.bonusHistory().reduce((sum, row) => sum + (row.points || 0), 0),
	);

	availablePoints = computed(() => this.totalPoints());

	blockedPoints = computed(() => 0);

	private loadDepartments(): void {
		this.apollo
			.query<GetDepartmentsResponse>({
				query: GET_DEPARTMENTS,
				fetchPolicy: 'cache-first',
			})
			.pipe(
				map(result => {
					const depts = result.data?.departments ?? [];
					// Фильтруем и форматируем данные, исключая null/undefined title
					return depts
						.filter(
							(dept: DepartmentOutput) =>
								dept.title !== null && dept.title !== undefined,
						)
						.map((dept: DepartmentOutput) => ({
							id: dept.id,
							title: dept.title || '',
						}))
						.sort(
							(a: { id: number; title: string }, b: { id: number; title: string }) =>
								(a.title || '').localeCompare(b.title || '', 'ru'),
						);
				}),
			)
			.subscribe({
				next: depts => {
					this.departments.set(depts);
					this.cdr.markForCheck();
				},
				error: error => {
					this.logger.error('Ошибка загрузки подразделений:', error);
					// Устанавливаем пустой массив при ошибке
					this.departments.set([]);
					this.cdr.markForCheck();
				},
			});
	}

	ngOnInit(): void {
		// Инициализация при первом запуске
		this.loadData();
		this.applyCanEditState();
	}

	ngOnChanges(changes: SimpleChanges): void {
		this.logger.info('BonusProgramOzonComponent: ngOnChanges вызван', {
			changes: Object.keys(changes),
			companyId: this.companyId,
			previousCompanyId: this.previousCompanyId,
			clientId: this.clientId,
			previousClientId: this.previousClientId,
		});

		// Отслеживаем изменения companyId и clientId
		const companyIdChanged = changes['companyId'] && this.companyId !== this.previousCompanyId;
		const clientIdChanged = changes['clientId'] && this.clientId !== this.previousClientId;

		if (companyIdChanged || clientIdChanged) {
			this.logger.info(
				'BonusProgramOzonComponent: Изменения обнаружены, перезагружаем данные',
				{
					companyIdChanged,
					clientIdChanged,
				},
			);

			// Сохраняем новые значения
			this.previousCompanyId = this.companyId;
			this.previousClientId = this.clientId;

			// Очищаем форму и контакты при смене компании/клиента
			this.clearData();

			// Перезагружаем данные
			this.loadData();
		}

		if (changes['canEdit']) {
			this.applyCanEditState();
		}
	}

	/** Без прав — только просмотр: форма отключена. С правами — редактирование. */
	private applyCanEditState(): void {
		if (this.canEdit) {
			this.form.enable({ emitEvent: false });
		} else {
			this.form.disable({ emitEvent: false });
		}
		this.cdr.markForCheck();
	}

	private loadData(): void {
		// Сначала загружаем контакты (клиента или компании), затем данные Ozon
		if (this.clientId) {
			// Если есть clientId, загружаем контакты конкретного клиента
			this.loadClientContacts(() => {
				// Загружаем данные Ozon после загрузки контактов
				this.loadOzonData();
			});
		} else if (this.companyId) {
			// Если есть companyId, загружаем контакты всех клиентов компании
			this.loadCompanyContacts(() => {
				// Загружаем данные Ozon после загрузки контактов
				this.loadOzonData();
			});
		} else {
			// Если нет ни clientId, ни companyId, загружаем данные Ozon без фильтрации
			this.loadOzonData();
		}
	}

	private clearData(): void {
		// Очищаем форму
		while (this.participantsArray.length > 0) {
			this.participantsArray.removeAt(0);
		}

		// Очищаем контакты
		this.clientContacts.set([]);

		// Сбрасываем предыдущие значения
		this.previousCompanyId = this.companyId;
		this.previousClientId = this.clientId;

		this.cdr.markForCheck();
	}

	private loadClientContacts(onComplete?: () => void): void {
		if (!this.clientId) {
			if (onComplete) {
				onComplete();
			}
			return;
		}

		this.apollo
			.query<GetClientContactsResponse, GetClientContactsVariables>({
				query: GET_CLIENT_CONTACTS,
				variables: { id: this.clientId },
				fetchPolicy: 'network-only',
			})
			.pipe(
				map(result => {
					const contacts = result.data?.client?.contacts ?? [];
					// Добавляем displayName для каждого контакта
					return contacts.map(
						(contact: {
							id: number;
							name: string | null;
							secondName: string | null;
							lastName: string | null;
							enabled: boolean;
							phones: Array<{
								id: number;
								phoneNumber: string;
								ext: string | null;
							}>;
						}) => ({
							...contact,
							displayName: this.getContactDisplayName(contact),
						}),
					);
				}),
			)
			.subscribe({
				next: contacts => {
					this.clientContacts.set(contacts);
					this.cdr.markForCheck();
					if (onComplete) {
						onComplete();
					}
				},
				error: error => {
					this.logger.error('Ошибка загрузки контактов клиента:', error);
					// Все равно загружаем данные Ozon даже при ошибке загрузки контактов
					if (onComplete) {
						onComplete();
					}
				},
			});
	}

	private loadCompanyContacts(onComplete?: () => void): void {
		if (!this.companyId) {
			if (onComplete) {
				onComplete();
			}
			return;
		}

		this.apollo
			.query<GetCompanyContactsResponse, GetCompanyContactsVariables>({
				query: GET_COMPANY_CONTACTS,
				variables: { id: this.companyId },
				fetchPolicy: 'network-only',
			})
			.pipe(
				map(result => {
					// Собираем все контакты всех клиентов компании
					const allContacts: Array<{
						id: number;
						name: string | null;
						secondName: string | null;
						lastName: string | null;
						enabled: boolean;
						phones: Array<{
							id: number;
							phoneNumber: string;
							ext: string | null;
						}>;
					}> = [];

					const clients = result.data?.company?.clients ?? [];
					for (const client of clients) {
						const contacts = client.contacts ?? [];
						allContacts.push(...contacts);
					}

					// Добавляем displayName для каждого контакта
					return allContacts.map(contact => ({
						...contact,
						displayName: this.getContactDisplayName(contact),
					}));
				}),
			)
			.subscribe({
				next: contacts => {
					this.clientContacts.set(contacts);
					this.cdr.markForCheck();
					if (onComplete) {
						onComplete();
					}
				},
				error: error => {
					this.logger.error('Ошибка загрузки контактов компании:', error);
					// Все равно загружаем данные Ozon даже при ошибке загрузки контактов
					if (onComplete) {
						onComplete();
					}
				},
			});
	}

	// Получить отображаемое имя контакта
	getContactDisplayName(contact: {
		name: string | null;
		secondName: string | null;
		lastName: string | null;
	}): string {
		const parts = [contact.name, contact.secondName, contact.lastName].filter(
			p => !!p && String(p).trim().length > 0,
		);
		return parts.join(' ').trim() || 'Без имени';
	}

	// Получить телефоны выбранного контакта
	getContactPhones(
		contactId: number | null,
	): Array<{ id: number; phoneNumber: string; ext: string | null }> {
		if (!contactId) {
			return [];
		}
		const contact = this.clientContacts().find(c => c.id === contactId);
		return contact?.phones ?? [];
	}

	/**
	 * Получить доступные подразделения для конкретного участника
	 * Исключает подразделения, выбранные другими участниками
	 */
	getAvailableDepartments(participantIndex: number): Array<{ id: number; title: string | null }> {
		// Получаем все подразделения
		const allDepartments = this.departments();

		// Собираем ID подразделений, выбранных другими участниками
		const selectedByOthers = new Set<number>();
		this.participantsArray.controls.forEach((participantGroup, index) => {
			if (index !== participantIndex) {
				const departments = (participantGroup as FormGroup).get('departments')?.value as
					| number[]
					| null
					| undefined;
				if (Array.isArray(departments)) {
					departments.forEach(deptId => {
						if (deptId !== null && deptId !== undefined) {
							selectedByOthers.add(deptId);
						}
					});
				}
			}
		});

		// Получаем подразделения, выбранные текущим участником (чтобы они оставались видимыми)
		const currentParticipantGroup = this.participantsArray.at(participantIndex) as
			| FormGroup
			| undefined;
		const currentSelected =
			(currentParticipantGroup?.get('departments')?.value as number[] | null | undefined) ||
			[];
		const currentSelectedSet = new Set<number>(
			Array.isArray(currentSelected) ? currentSelected : [],
		);

		// Фильтруем: оставляем только те подразделения, которые либо не выбраны другими,
		// либо уже выбраны текущим участником
		return allDepartments.filter(
			dept => !selectedByOthers.has(dept.id) || currentSelectedSet.has(dept.id),
		);
	}

	// Обработчик изменения контакта
	onContactChange(participantIndex: number, contactId: number | null): void {
		const participantGroup = this.participantsArray.at(participantIndex) as FormGroup;
		if (!participantGroup) {
			return;
		}

		// Устанавливаем contactPersonId
		participantGroup.patchValue(
			{
				contactPersonId: contactId,
				phoneId: null, // Сбрасываем телефон при смене контакта
			},
			{ emitEvent: false },
		);

		// Обновляем отображаемое имя контакта
		if (contactId) {
			const contact = this.clientContacts().find(c => c.id === contactId);
			if (contact) {
				const contactName = this.getContactDisplayName(contact);
				participantGroup.patchValue({ contactName }, { emitEvent: false });
			}
		}

		this.cdr.markForCheck();
	}

	// Обработчик изменения подразделений
	onDepartmentsChange(): void {
		// При изменении подразделений у одного участника,
		// нужно обновить список доступных подразделений для всех участников
		this.cdr.detectChanges();
	}

	// Обработчик изменения телефона
	// tooltipContent: string | TemplateRef<HTMLElement> | undefined;

	onPhoneChange(participantIndex: number, phoneId: number | null): void {
		const participantGroup = this.participantsArray.at(participantIndex) as FormGroup;
		if (!participantGroup) {
			return;
		}

		// Устанавливаем phoneId
		participantGroup.patchValue({ phoneId }, { emitEvent: false });

		// Обновляем отображаемый номер телефона
		if (phoneId) {
			const contactId = participantGroup.get('contactPersonId')?.value;
			const phones = this.getContactPhones(contactId);
			const phone = phones.find(p => p.id === phoneId);
			if (phone) {
				participantGroup.patchValue({ phone: phone.phoneNumber }, { emitEvent: false });
			}
		}

		this.cdr.markForCheck();
	}

	private loadOzonData(): void {
		// Получаем contactPersonIds из загруженных контактов для фильтрации Ozon
		const contactPersonIds = this.clientContacts()
			.map(contact => contact.id)
			.filter((id): id is number => id !== null && id !== undefined);

		// Формируем фильтр для Ozon
		const filter: GetOzonsVariables['filter'] =
			contactPersonIds.length > 0 ? { contactPersonIds } : undefined;

		this.apollo
			.query<GetOzonsResponse, GetOzonsVariables>({
				query: GET_OZONS,
				variables: { filter },
				fetchPolicy: 'network-only',
			})
			.pipe(map(result => result.data?.ozons ?? []))
			.subscribe({
				next: ozons => {
					if (!ozons || ozons.length === 0) {
						// Если нет данных Ozon, создаем пустого участника
						if (this.participantsArray.length === 0) {
							this.addParticipant({
								ozonId: null,
								contactPersonId: null,
								phoneId: null,
								points: 0,
								contactName: '',
								phone: '',
								approved: false,
								departments: [],
								rewards: [],
							});
						}
						this.applyCanEditState();
						return;
					}

					// Обрабатываем все элементы массива ozons
					for (const ozon of ozons) {
						// Ищем существующего участника с таким же ozonId
						let participantGroup: FormGroup | null = null;

						for (let i = 0; i < this.participantsArray.length; i++) {
							const group = this.participantsArray.at(i) as FormGroup;
							const existingOzonId = group.get('ozonId')?.value;
							// Обновляем только если ozonId точно совпадает
							if (
								existingOzonId === ozon.id ||
								String(existingOzonId) === String(ozon.id)
							) {
								participantGroup = group;
								break;
							}
						}

						// Если не нашли участника с таким ozonId, создаем нового
						if (!participantGroup) {
							this.addParticipant();
							participantGroup = this.participantsArray.at(
								this.participantsArray.length - 1,
							) as FormGroup;
						}

						// Обновляем найденного участника
						if (participantGroup) {
							// Используем contactPersonId и phoneId напрямую из OzonOutput
							const contactPersonId = ozon.contactPersonId;
							const phoneId = ozon.phoneId;

							// Получаем отображаемые значения для contactName и phone
							let contactName = '';
							if (ozon.contactPerson) {
								const parts = [
									ozon.contactPerson.name,
									ozon.contactPerson.secondName,
									ozon.contactPerson.lastName,
								].filter(p => !!p && String(p).trim().length > 0);
								contactName = parts.join(' ').trim();
							}

							const phoneValue = ozon.phone?.phoneNumber ?? '';

							// Загружаем brandRates (rate) для участника
							const brandRates = ozon.brandRates ?? [];
							const rewardsArray = participantGroup.get('rewards') as FormArray;

							// Очищаем существующие rewards
							while (rewardsArray.length > 0) {
								rewardsArray.removeAt(0);
							}

							// Добавляем rewards из brandRates
							for (const brandRate of brandRates) {
								rewardsArray.push(
									this.fb.group({
										id: [brandRate.id ?? null],
										brandId: [brandRate.brandId ?? null, Validators.required],
										percent: [
											brandRate.rate ?? DEFAULT_RATE,
											Validators.required,
										],
									}),
								);
							}

							// Загружаем departments для участника
							const departmentIds = (ozon.departments ?? []).map(
								dept => dept.departmentId,
							);

							// Устанавливаем значения из OzonOutput
							participantGroup.patchValue(
								{
									ozonId: ozon.id,
									contactPersonId: contactPersonId,
									phoneId: phoneId,
									contactName: contactName,
									phone: phoneValue,
									approved: ozon.approved ?? true,
									departments: departmentIds,
								},
								{ emitEvent: false },
							);
						}
					}

					// Обновляем представление после обработки всех участников
					this.saveInitialFormValue();
					this.applyCanEditState();
					this.cdr.markForCheck();
				},
				error: () => {
					// При ошибке загрузки Ozon создаем пустого участника
					if (this.participantsArray.length === 0) {
						this.addParticipant({
							ozonId: null,
							contactPersonId: null,
							phoneId: null,
							points: 0,
							contactName: '',
							phone: '',
							approved: false,
							departments: [],
							rewards: [],
						});
					}
					this.applyCanEditState();
				},
			});
	}

	private createParticipantGroup(data?: ParticipantForm): FormGroup {
		const rewardsArray = this.fb.array<FormGroup>([]);

		if (data?.rewards?.length) {
			for (const reward of data.rewards) {
				rewardsArray.push(
					this.fb.group({
						id: [reward.id ?? null],
						brandId: [reward.brandId ?? null, Validators.required],
						percent: [reward.percent ?? DEFAULT_RATE, Validators.required],
					}),
				);
			}
		} else {
			// Дефолтные бренды и rate по образцу etsgroup9 при создании нового участника
			for (const item of DEFAULT_BRAND_RATES) {
				rewardsArray.push(
					this.fb.group({
						id: [null],
						brandId: [item.brandId, Validators.required],
						percent: [item.rate, Validators.required],
					}),
				);
			}
		}

		const group = this.fb.group({
			ozonId: [data?.ozonId ?? null],
			contactPersonId: [data?.contactPersonId ?? null, Validators.required],
			phoneId: [data?.phoneId ?? null, Validators.required],
			points: [data?.points ?? null],
			contactName: [data?.contactName ?? ''], // Для отображения, не валидируется
			phone: [data?.phone ?? ''], // Для отображения, не валидируется
			approved: [data?.approved ?? false], // Доступ к бонусной программе (по умолчанию false для новых участников)
			departments: [data?.departments ?? []],
			rewards: rewardsArray,
		});

		// Управляем disabled для phoneId через FormControl, а не [disabled] в шаблоне (избегаем "changed after checked")
		const contactPersonIdCtrl = group.get('contactPersonId');
		const phoneIdCtrl = group.get('phoneId');
		const updatePhoneIdState = (): void => {
			const hasContact = !!contactPersonIdCtrl?.value;
			if (hasContact) {
				phoneIdCtrl?.enable();
			} else {
				phoneIdCtrl?.disable({ emitEvent: false });
				group.patchValue({ phoneId: null }, { emitEvent: false });
			}
		};
		updatePhoneIdState();
		const sub = contactPersonIdCtrl?.valueChanges.subscribe(updatePhoneIdState);
		(group as FormGroup & { _phoneIdSub?: Subscription })._phoneIdSub = sub ?? undefined;

		return group;
	}

	addParticipant(data?: ParticipantForm): void {
		this.participantsArray.push(this.createParticipantGroup(data));
		// Отмечаем форму как измененную при добавлении участника
		this.form.markAsDirty();
		this.cdr.markForCheck();
	}

	removeParticipant(index: number): void {
		const participant = this.participantsArray.at(index) as
			| (FormGroup & { _phoneIdSub?: Subscription })
			| undefined;
		if (!participant) {
			return;
		}

		const participantName = participant.get('contactName')?.value || 'участника';
		const confirmed = window.confirm(
			`Вы уверены, что хотите удалить участника "${participantName}"? Это действие нельзя отменить.`,
		);

		if (confirmed && index >= 0 && index < this.participantsArray.length) {
			participant._phoneIdSub?.unsubscribe();
			this.participantsArray.removeAt(index);
			// Отмечаем форму как измененную при удалении участника
			this.form.markAsDirty();
			this.cdr.markForCheck();
		}
	}

	getParticipantRewardsArray(index: number): FormArray | null {
		const group = this.participantsArray.at(index) as FormGroup | undefined;
		if (!group) {
			return null;
		}
		return group.get('rewards') as FormArray;
	}

	addParticipantRewardRow(participantIndex: number): void {
		const rewardsArray = this.getParticipantRewardsArray(participantIndex);
		if (!rewardsArray) {
			return;
		}
		rewardsArray.push(
			this.fb.group({
				id: [null],
				brandId: [null, Validators.required],
				percent: [DEFAULT_RATE, Validators.required],
			}),
		);
		// Отмечаем форму как измененную
		this.form.markAsDirty();
		// Используем detectChanges для немедленного обновления UI
		this.cdr.detectChanges();
	}

	removeParticipantRewardRow(participantIndex: number, rewardIndex: number): void {
		const rewardsArray = this.getParticipantRewardsArray(participantIndex);
		if (!rewardsArray) {
			return;
		}
		if (rewardIndex >= 0 && rewardIndex < rewardsArray.length) {
			rewardsArray.removeAt(rewardIndex);
			// Отмечаем форму как измененную
			this.form.markAsDirty();
			this.cdr.markForCheck();
		}
	}

	/**
	 * Возвращает функцию для удаления reward по индексу участника
	 */
	getRemoveRewardHandler(participantIndex: number): (index: number) => void {
		return (rewardIndex: number) => {
			this.removeParticipantRewardRow(participantIndex, rewardIndex);
		};
	}

	hasParticipantRewards(participantIndex: number): boolean {
		const rewardsArray = this.getParticipantRewardsArray(participantIndex);
		return !!rewardsArray && rewardsArray.length > 0;
	}

	/**
	 * Сохраняет начальные значения формы для отслеживания изменений
	 */
	private saveInitialFormValue(): void {
		this.initialFormValue = JSON.parse(JSON.stringify(this.form.getRawValue()));
		// Помечаем всю форму и все вложенные контролы как pristine
		this.form.markAsPristine();
		this.participantsArray.controls.forEach(participantGroup => {
			(participantGroup as FormGroup).markAsPristine();
			const rewardsArray = (participantGroup as FormGroup).get('rewards') as FormArray;
			if (rewardsArray) {
				rewardsArray.controls.forEach(rewardControl => {
					rewardControl.markAsPristine();
				});
			}
		});
	}

	/**
	 * Проверяет, изменилась ли форма
	 */
	isFormDirty(): boolean {
		// Если нет начального значения, форма не считается измененной
		if (!this.initialFormValue || Object.keys(this.initialFormValue).length === 0) {
			return false;
		}

		// Сравниваем текущее значение формы с начальным
		const currentValue = JSON.stringify(this.form.getRawValue());
		const initialValue = JSON.stringify(this.initialFormValue);

		return currentValue !== initialValue;
	}

	/**
	 * Отменяет изменения и восстанавливает форму к начальному состоянию
	 */
	onCancel(): void {
		this.logger.info('BonusProgramOzonComponent: onCancel вызван', {
			hasInitialFormValue: !!this.initialFormValue,
			initialFormValueKeys: this.initialFormValue ? Object.keys(this.initialFormValue) : [],
			currentParticipantsCount: this.participantsArray.length,
		});

		if (!this.initialFormValue || Object.keys(this.initialFormValue).length === 0) {
			this.logger.warn('BonusProgramOzonComponent: Нет initialFormValue для отмены');
			this.notificationService.addToast('Нет изменений для отмены', 'warning');
			return;
		}

		this.logger.info('BonusProgramOzonComponent: Отмена изменений', {
			initialFormValue: JSON.parse(JSON.stringify(this.initialFormValue)),
		});

		// Очищаем всех участников
		while (this.participantsArray.length > 0) {
			this.participantsArray.removeAt(0);
		}

		// Восстанавливаем участников из initialFormValue
		const initialParticipants =
			(this.initialFormValue['participants'] as ParticipantForm[]) || [];
		this.logger.info('BonusProgramOzonComponent: Восстановление участников', {
			initialParticipantsCount: initialParticipants.length,
			initialParticipants: JSON.parse(JSON.stringify(initialParticipants)),
		});

		if (Array.isArray(initialParticipants) && initialParticipants.length > 0) {
			for (const participantData of initialParticipants) {
				const participantGroup = this.createParticipantGroup(participantData);

				// Восстанавливаем отображаемые значения контактов и телефонов
				const contactPersonId = participantGroup.get('contactPersonId')?.value;
				if (contactPersonId) {
					const contact = this.clientContacts().find(c => c.id === contactPersonId);
					if (contact) {
						const contactName = this.getContactDisplayName(contact);
						participantGroup.patchValue({ contactName }, { emitEvent: false });
						this.logger.info('BonusProgramOzonComponent: Восстановлен contactName', {
							contactPersonId,
							contactName,
						});
					}
				}

				const phoneId = participantGroup.get('phoneId')?.value;
				if (phoneId && contactPersonId) {
					const phones = this.getContactPhones(contactPersonId);
					const phone = phones.find(p => p.id === phoneId);
					if (phone) {
						const phoneValue =
							phone.phoneNumber + (phone.ext ? ` (доб. ${phone.ext})` : '');
						participantGroup.patchValue({ phone: phoneValue }, { emitEvent: false });
						this.logger.info('BonusProgramOzonComponent: Восстановлен phone', {
							phoneId,
							phoneValue,
						});
					}
				}

				participantGroup.markAsPristine();

				// Помечаем rewards как pristine
				const rewardsArray = participantGroup.get('rewards') as FormArray;
				if (rewardsArray) {
					rewardsArray.controls.forEach(rewardControl => {
						rewardControl.markAsPristine();
					});
					rewardsArray.markAsPristine();
				}

				this.participantsArray.push(participantGroup);
			}
		} else if (initialParticipants.length === 0) {
			// Если нет участников в initialFormValue, создаем пустого участника
			this.addParticipant();
			this.logger.info('BonusProgramOzonComponent: Создан пустой участник после отмены');
		}

		// Помечаем всю форму как pristine
		this.form.markAsPristine();

		// Принудительно обновляем UI
		this.cdr.detectChanges();

		this.notificationService.addToast('Изменения отменены', 'ok');
		this.logger.info('BonusProgramOzonComponent: Отмена завершена', {
			participantsCount: this.participantsArray.length,
			formDirty: this.form.dirty,
			isFormDirty: this.isFormDirty(),
		});
	}

	/**
	 * Обрабатывает успешное создание Ozon и обновляет форму
	 */
	private handleCreateSuccess(
		ozon: OzonOutput,
		participantGroup: FormGroup,
		index: number,
		type: 'create' | 'update',
	): SaveResult {
		this.logger.info(
			`BonusProgramOzonComponent: Обновление формы для участника ${index + 1} (${type.toUpperCase()})`,
			{
				ozonId: ozon.id,
				brandRatesCount: ozon.brandRates?.length ?? 0,
				departmentsCount: ozon.departments?.length ?? 0,
				approved: ozon.approved,
				contactPersonId: ozon.contactPersonId,
				phoneId: ozon.phoneId,
			},
		);

		// Обновляем форму с сохраненными данными
		const rewardsArray = participantGroup.get('rewards') as FormArray;

		// Очищаем существующие rewards
		while (rewardsArray.length > 0) {
			rewardsArray.removeAt(0);
		}

		// Добавляем rewards из brandRates
		if (ozon.brandRates && ozon.brandRates.length > 0) {
			this.logger.info(
				`BonusProgramOzonComponent: Добавление ${ozon.brandRates.length} rewards для участника ${index + 1}`,
				{
					brandRates: ozon.brandRates,
				},
			);
			for (const brandRate of ozon.brandRates) {
				const rewardGroup = this.fb.group({
					id: [brandRate.id ?? null],
					brandId: [brandRate.brandId ?? null, Validators.required],
					percent: [brandRate.rate ?? DEFAULT_RATE, Validators.required],
				});
				rewardGroup.markAsPristine();
				rewardsArray.push(rewardGroup);
			}
		} else {
			this.logger.info(
				`BonusProgramOzonComponent: Нет brandRates для участника ${index + 1}`,
			);
		}

		// Загружаем departments из ответа
		const departmentIds = (ozon.departments ?? []).map(dept => dept.departmentId);

		// Обновляем contactName и phone из ответа
		let contactName = '';
		if (ozon.contactPerson) {
			const parts = [
				ozon.contactPerson.name,
				ozon.contactPerson.secondName,
				ozon.contactPerson.lastName,
			].filter(p => !!p && String(p).trim().length > 0);
			contactName = parts.join(' ').trim();
		}
		const phoneValue = ozon.phone?.phoneNumber ?? '';

		// Обновляем departments через setValue для гарантированного обновления
		const departmentsControl = participantGroup.get('departments');
		if (departmentsControl) {
			departmentsControl.setValue(departmentIds, { emitEvent: false });
			departmentsControl.markAsPristine();
			this.logger.info(
				`BonusProgramOzonComponent: Departments обновлены для участника ${index + 1}`,
				{
					departmentIds,
					departmentsValue: departmentsControl.value,
				},
			);
		}

		// Обновляем остальные поля через patchValue
		participantGroup.patchValue(
			{
				ozonId: ozon.id,
				contactPersonId: ozon.contactPersonId,
				phoneId: ozon.phoneId,
				contactName: contactName,
				phone: phoneValue,
				approved: ozon.approved ?? true,
			},
			{ emitEvent: false },
		);

		// Помечаем rewards как pristine после обновления
		rewardsArray.controls.forEach(control => {
			control.markAsPristine();
		});
		rewardsArray.markAsPristine();

		this.logger.info(
			`BonusProgramOzonComponent: Форма обновлена для участника ${index + 1} (${type.toUpperCase()})`,
			{
				participantGroupValue: participantGroup.value,
				rewardsArrayLength: rewardsArray.length,
				departmentsValue: participantGroup.get('departments')?.value,
			},
		);

		return {
			success: true as const,
			index,
			type: type as 'create' | 'update',
			ozon,
		};
	}

	onSave(): void {
		if (this.form.invalid) {
			this.form.markAllAsTouched();
			this.notificationService.addToast(
				'Пожалуйста, заполните все обязательные поля',
				'error',
			);
			return;
		}

		const participants = this.participantsArray;
		if (participants.length === 0) {
			this.notificationService.addToast('Нет участников для сохранения', 'error');
			return;
		}

		// Создаем массив Observable для каждого участника
		const saveObservables: Observable<SaveResult>[] = [];

		participants.controls.forEach((participantGroup, index) => {
			const formValue = (participantGroup as FormGroup).value;
			const ozonId = formValue.ozonId;
			const contactPersonId = formValue.contactPersonId;
			const phoneId = formValue.phoneId;
			const approved = formValue.approved ?? false;
			const rewards = formValue.rewards || [];
			const departments = formValue.departments || [];

			this.logger.info(`BonusProgramOzonComponent: Обработка участника ${index + 1}`, {
				ozonId,
				contactPersonId,
				phoneId,
				approved,
				rewardsCount: rewards.length,
				departmentsCount: departments.length,
				formValue,
			});

			// Проверяем наличие обязательных полей
			if (!contactPersonId || !phoneId) {
				this.logger.warn(`Участник ${index + 1}: отсутствуют обязательные поля`, {
					contactPersonId,
					phoneId,
					formValue,
				});
				return;
			}

			// Валидация rewards
			const invalidRewards = rewards.filter(
				(reward: { brandId: number | null; percent: number | null }) =>
					!reward.brandId || !reward.percent,
			);
			if (invalidRewards.length > 0) {
				this.logger.warn(`Участник ${index + 1}: найдены невалидные rewards`, {
					invalidRewards,
					allRewards: rewards,
				});
			}

			// Формируем brandRates из rewards
			// ВАЖНО: всегда отправляем id: undefined для полной пересборки на бэкенде
			const brandRates = rewards
				.filter(
					(reward: { brandId: number | null; percent: number | null }) =>
						reward.brandId && reward.percent,
				)
				.map((reward: { id: string | null; brandId: number; percent: number }) => ({
					id: undefined, // Всегда undefined для полной пересборки
					brandId: reward.brandId,
					rate: reward.percent,
				}));

			// Если есть ozonId - удаляем существующий и создаем новый через CREATE
			// Иначе просто создаем новый
			if (ozonId) {
				// DELETE + CREATE: сначала удаляем существующий, затем создаем новый
				this.logger.info(
					`BonusProgramOzonComponent: Удаление существующего Ozon для участника ${index + 1}`,
					{
						ozonId,
					},
				);

				// DELETE + CREATE: сначала удаляем существующий, затем создаем новый
				const createInput: OzonCreateInput = {
					approved: approved,
					contactPersonId: contactPersonId,
					phoneId: phoneId,
				};

				// Добавляем brandRates только если они есть
				if (brandRates.length > 0) {
					createInput.brandRates = brandRates;
				}

				// Добавляем departmentIds только если они есть
				if (departments.length > 0) {
					createInput.departmentIds = departments;
				}

				const deleteThenCreateObs = this.apollo
					.mutate<DeleteOzonResponse, DeleteOzonVariables>({
						mutation: DELETE_OZON,
						variables: {
							id: ozonId,
						},
					})
					.pipe(
						map(deleteResult => {
							this.logger.info(
								`BonusProgramOzonComponent: DELETE успешен для участника ${index + 1}`,
								{
									result: deleteResult.data?.deleteOzon,
								},
							);
							return deleteResult;
						}),
						catchError(error => {
							this.logger.error(
								`Ошибка удаления Ozon для участника ${index + 1}:`,
								error,
							);
							throw error;
						}),
						switchMap(() => {
							// После удаления создаем новый через CREATE
							this.logger.info(
								`BonusProgramOzonComponent: Отправка CREATE после DELETE для участника ${index + 1}`,
								{
									createInput,
									brandRatesCount: brandRates.length,
									departmentsCount: departments.length,
								},
							);

							return this.apollo.mutate<CreateOzonResponse, CreateOzonVariables>({
								mutation: CREATE_OZON,
								variables: {
									input: createInput as CreateOzonVariables['input'],
								},
							});
						}),
						map(createResult => {
							const ozon = createResult.data?.createOzon;
							if (ozon) {
								return this.handleCreateSuccess(
									ozon,
									participantGroup as FormGroup,
									index,
									'update',
								);
							}
							this.logger.warn(
								`BonusProgramOzonComponent: CREATE после DELETE не удался для участника ${index + 1}`,
							);
							return { success: false as const, index, type: 'update' as const };
						}),
						catchError(error => {
							this.logger.error(
								`Ошибка создания Ozon после DELETE для участника ${index + 1}:`,
								error,
							);
							return of({
								success: false as const,
								index,
								type: 'update' as const,
								error,
							});
						}),
					);

				saveObservables.push(deleteThenCreateObs);
			} else {
				// CREATE: OzonCreateInput
				const createInput: OzonCreateInput = {
					approved: approved,
					contactPersonId: contactPersonId,
					phoneId: phoneId,
				};

				// Добавляем brandRates только если они есть
				if (brandRates.length > 0) {
					createInput.brandRates = brandRates;
				}

				// Добавляем departmentIds только если они есть
				if (departments.length > 0) {
					createInput.departmentIds = departments;
				}

				this.logger.info(
					`BonusProgramOzonComponent: Отправка CREATE для участника ${index + 1}`,
					{
						createInput,
						brandRatesCount: brandRates.length,
						departmentsCount: departments.length,
					},
				);

				const createObs = this.apollo
					.mutate<CreateOzonResponse, CreateOzonVariables>({
						mutation: CREATE_OZON,
						variables: {
							input: createInput as CreateOzonVariables['input'],
						},
					})
					.pipe(
						map(result => {
							this.logger.info(
								`BonusProgramOzonComponent: Получен ответ CREATE для участника ${index + 1}`,
								{
									result: result.data,
									hasCreateOzon: !!result.data?.createOzon,
								},
							);

							const ozon = result.data?.createOzon;
							if (ozon) {
								return this.handleCreateSuccess(
									ozon,
									participantGroup as FormGroup,
									index,
									'create',
								);
							}
							this.logger.warn(
								`BonusProgramOzonComponent: CREATE не удался для участника ${index + 1}`,
								{
									result: result.data,
								},
							);
							return { success: false as const, index, type: 'create' as const };
						}),
						catchError(error => {
							this.logger.error(`Ошибка создания участника ${index + 1}:`, error);
							return of({
								success: false as const,
								index,
								type: 'create' as const,
								error,
							});
						}),
					);
				saveObservables.push(createObs);
			}
		});

		// Если нет валидных операций
		if (saveObservables.length === 0) {
			this.notificationService.addToast(
				'Не удалось сохранить участников. Проверьте заполнение полей.',
				'error',
			);
			return;
		}

		// Ждем завершения всех операций
		forkJoin(saveObservables).subscribe({
			next: (results: SaveResult[]) => {
				const successCount = results.filter(r => r.success).length;
				const errorCount = results.filter(r => !r.success).length;

				// Показываем уведомления об ошибках
				results.forEach(result => {
					if (!result.success) {
						const action = result.type === 'create' ? 'создания' : 'обновления';
						this.notificationService.addToast(
							`Ошибка ${action} участника ${result.index + 1}`,
							'error',
						);
					}
				});

				// Показываем общее уведомление об успехе
				if (successCount > 0) {
					const action = errorCount === 0 ? 'сохранены' : 'частично сохранены';
					this.notificationService.addToast(
						`Данные участников ${action} (${successCount} из ${results.length})`,
						successCount === results.length ? 'ok' : 'warning',
					);

					// Помечаем все обновленные участники как pristine
					results.forEach(result => {
						if (result.success) {
							const participantGroup = this.participantsArray.at(
								result.index,
							) as FormGroup;
							if (participantGroup) {
								this.logger.info(
									`BonusProgramOzonComponent: Помечаем участника ${result.index + 1} как pristine`,
									{
										participantValue: participantGroup.value,
									},
								);

								participantGroup.markAsPristine();
								const rewardsArray = participantGroup.get('rewards') as FormArray;
								if (rewardsArray) {
									rewardsArray.controls.forEach(control => {
										control.markAsPristine();
									});
								}
							} else {
								this.logger.warn(
									`BonusProgramOzonComponent: Не найден participantGroup для индекса ${result.index}`,
								);
							}
						}
					});

					// Сохраняем текущее состояние формы как начальное после успешного сохранения
					this.logger.info(
						'BonusProgramOzonComponent: Сохранение начального состояния формы',
						{
							formValue: this.form.getRawValue(),
						},
					);
					this.saveInitialFormValue();
					this.logger.info('BonusProgramOzonComponent: Начальное состояние сохранено', {
						formDirty: this.form.dirty,
						isFormDirty: this.isFormDirty(),
					});
				}

				// Обновляем представление
				this.cdr.markForCheck();
				this.logger.info('BonusProgramOzonComponent: markForCheck вызван');

				// Принудительно обновляем UI для rewards и departments
				this.participantsArray.controls.forEach(participantGroup => {
					const group = participantGroup as FormGroup;
					const rewardsArray = group.get('rewards') as FormArray;
					const departmentsControl = group.get('departments');

					if (rewardsArray) {
						rewardsArray.updateValueAndValidity({ emitEvent: false });
					}
					if (departmentsControl) {
						departmentsControl.updateValueAndValidity({ emitEvent: false });
					}
				});

				this.cdr.detectChanges();
			},
			error: error => {
				this.logger.error('Ошибка при сохранении участников:', error);
				this.notificationService.addToast('Ошибка при сохранении участников', 'error');
			},
		});
	}

	getFieldErrors(
		formGroup: AbstractControl | null,
		fieldName: string,
	): { message: string } | null {
		if (!formGroup || !(formGroup instanceof FormGroup)) {
			return null;
		}
		const control = formGroup.get(fieldName);
		if (!control || !control.errors || (!control.touched && !control.dirty)) {
			return null;
		}
		if (control.hasError('required')) {
			return { message: 'Обязательное поле' };
		}
		return { message: 'Неверное значение' };
	}

	isControlInvalid(formGroup: AbstractControl | null, fieldName: string): boolean {
		if (!formGroup || !(formGroup instanceof FormGroup)) {
			return false;
		}
		const control = formGroup.get(fieldName);
		return !!(control && control.invalid && (control.touched || control.dirty));
	}

	/**
	 * Получает все ошибки формы для логирования
	 */
	private getFormErrors(form: FormGroup | FormArray, path = ''): Record<string, unknown> {
		const errors: Record<string, unknown> = {};
		Object.keys(form.controls).forEach(key => {
			const control = form.get(key);
			if (control) {
				const currentPath = path ? `${path}.${key}` : key;
				if (control.errors) {
					errors[currentPath] = control.errors;
				}
				if (control instanceof FormGroup || control instanceof FormArray) {
					const nestedErrors = this.getFormErrors(control, currentPath);
					Object.assign(errors, nestedErrors);
				}
			}
		});
		return errors;
	}
}
