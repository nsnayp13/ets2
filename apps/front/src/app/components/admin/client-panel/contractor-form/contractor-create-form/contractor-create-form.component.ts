import {
	ChangeDetectionStrategy,
	Component,
	effect,
	inject,
	input,
	signal,
	untracked,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { LoggerService } from '../../../../../core/services/logger.service';
import { ButtonComponent } from '@ui/components/buttons/button/button.component';

import {
	CREATE_CONTRACTOR,
	UPDATE_CONTRACTOR,
	CreateContractorResponse,
	UpdateContractorResponse,
	GET_CONTRACTOR,
	GetContractorResponse,
} from '../contractor-form.graphql';
import { ContractorFormData } from '../contractor-form.component';
import { ContractorSearchInputComponent } from '../contractor-search-input/contractor-search-input.component';
import { TypedFormConfig } from '../../../../../shared/components/form-base/form-builder.interface';
import {
	createFormConfig,
	createNumberField,
	createStringField,
} from '../../../../../shared/components/form-base/form-config.helper';
import { GqlFormConfig } from '../../../../../shared/components/base-gql-form/base-gql-form.config';
import { ContractorCreateInput, ContractorOutput } from '@common/back-gql/graphql';
import { BaseGqlFormSignalsComponent } from '../../../../../shared/components/base-gql-form/base-gql-form-signals.component';
import { FormBaseComponent } from '../../../../../shared/components/form-base/form-base.component';
import { CompanyService } from '../../services/company.service';

type ContractorUpdateInput = ContractorCreateInput & { id: number };

// Конфигурация полей формы для юридического лица (только для создания)
const LegalEntityFormFieldsConfig: TypedFormConfig<ContractorFormData> = createFormConfig({
	id: createNumberField('ID', {
		hidden: true,
	}),
	inn: createStringField('ИИН', {
		placeholder: 'Введите ИИН',
		required: true,
		maxLength: 20,
	}),
});

// Конфигурация полей формы для частного лица
const IndividualFormFieldsConfig: TypedFormConfig<ContractorFormData> = createFormConfig({
	id: createNumberField('ID', {
		hidden: true,
	}),
	title: createStringField('Название', {
		placeholder: 'Введите название',
		required: true,
		maxLength: 255,
	}),
	inn: createStringField('ИНН', {
		placeholder: 'Введите ИНН',
		required: false,
		maxLength: 20,
	}),
	kpp: createStringField('КПП', {
		placeholder: 'Введите КПП',
		required: false,
		maxLength: 30,
	}),
	code1c: createStringField('Код контрагента в 1C ЦБ', {
		placeholder: 'Введите код для поиска',
		required: false,
		maxLength: 8,
	}),
	lastName: createStringField('Фамилия', {
		placeholder: 'Введите фамилию',
		required: true,
		maxLength: 255,
	}),
	firstName: createStringField('Имя', {
		placeholder: 'Введите имя',
		required: true,
		maxLength: 255,
	}),
	secondName: createStringField('Отчество', {
		placeholder: 'Введите отчество',
		required: true,
		maxLength: 255,
	}),
});

// Полная конфигурация формы для юридического лица
const LegalEntityFormFullConfig: GqlFormConfig<
	ContractorFormData,
	ContractorOutput,
	ContractorCreateInput,
	ContractorUpdateInput
> = {
	formConfig: LegalEntityFormFieldsConfig,
	gql: {
		get: GET_CONTRACTOR,
		create: CREATE_CONTRACTOR,
		update: UPDATE_CONTRACTOR,
	},
	mapper: {
		backendToForm: (backend: ContractorOutput): ContractorFormData => ({
			id: backend.id ?? null,
			inn: backend.inn ?? null,
			title: backend.title ?? null,
			kpp: backend.kpp ?? null,
			fullName: backend.fullName ?? null,
			address: backend.address ?? null,
			typeId: backend.typeId ?? null,
		}),

		formToCreateInput: (form: ContractorFormData): ContractorCreateInput => ({
			inn: form.inn ?? undefined,
			title: form.title ?? undefined,
			kpp: form.kpp ?? undefined,
			fullName: form.fullName ?? undefined,
			address: form.address ?? undefined,
			typeId: form.typeId ?? undefined,
		}),

		extractGetResponse: (response: GetContractorResponse): ContractorOutput => {
			if (!response.contractor) {
				throw new Error('Контрагент не найден');
			}
			return response.contractor;
		},

		extractCreateResponse: (response: CreateContractorResponse): ContractorOutput => {
			return response.createContractor;
		},
		formToUpdateInput: (form: ContractorFormData): ContractorUpdateInput => ({
			id: form.id as number,
			inn: form.inn ?? undefined,
			title: form.title ?? undefined,
			kpp: form.kpp ?? undefined,
			fullName: form.fullName ?? undefined,
			address: form.address ?? undefined,
			typeId: form.typeId ?? undefined,
		}),
		extractUpdateResponse: (response: UpdateContractorResponse): ContractorOutput =>
			response.updateContractor,
	},
	meta: {
		entityName: 'контрагент',
		loadingMessage: 'Загрузка данных контрагента...',
		canCreate: true,
		canUpdate: true,
		canDelete: false,
		showAutoToast: false,
		emptyFormData: (): ContractorFormData => ({
			inn: null,
			title: null,
			kpp: null,
			fullName: null,
			address: null,
			typeId: null,
		}),
	},
};

// Полная конфигурация формы для частного лица
const IndividualFormFullConfig: GqlFormConfig<
	ContractorFormData,
	ContractorOutput,
	ContractorCreateInput,
	ContractorUpdateInput
> = {
	formConfig: IndividualFormFieldsConfig,
	gql: {
		get: GET_CONTRACTOR,
		create: CREATE_CONTRACTOR,
		update: UPDATE_CONTRACTOR,
	},
	mapper: {
		backendToForm: (backend: ContractorOutput): ContractorFormData => ({
			id: backend.id ?? null,
			title: backend.title ?? null,
			inn: backend.inn ?? null,
			kpp: backend.kpp ?? null,
			code1c: backend.code1c ?? null,
			firstName: backend.firstName ?? null,
			secondName: backend.secondName ?? null,
			lastName: backend.lastName ?? null,
		}),

		formToCreateInput: (form: ContractorFormData): ContractorCreateInput => ({
			typeId: 3,
			title: form.title ?? undefined,
			inn: form.inn ?? undefined,
			kpp: form.kpp ?? undefined,
			firstName: form.firstName ?? undefined,
			secondName: form.secondName ?? undefined,
			lastName: form.lastName ?? undefined,
		}),

		extractGetResponse: (response: GetContractorResponse): ContractorOutput => {
			if (!response.contractor) {
				throw new Error('Контрагент не найден');
			}
			return response.contractor;
		},

		extractCreateResponse: (response: CreateContractorResponse): ContractorOutput => {
			return response.createContractor;
		},
		formToUpdateInput: (form: ContractorFormData): ContractorUpdateInput => ({
			id: form.id as number,
			typeId: 3,
			title: form.title ?? undefined,
			inn: form.inn ?? undefined,
			kpp: form.kpp ?? undefined,
			firstName: form.firstName ?? undefined,
			secondName: form.secondName ?? undefined,
			lastName: form.lastName ?? undefined,
		}),
		extractUpdateResponse: (response: UpdateContractorResponse): ContractorOutput =>
			response.updateContractor,
	},
	meta: {
		entityName: 'контрагент',
		loadingMessage: 'Загрузка данных контрагента...',
		canCreate: true,
		canUpdate: true,
		canDelete: false,
		showAutoToast: false,
		emptyFormData: (): ContractorFormData => ({
			code1c: null,
			firstName: null,
			secondName: null,
			lastName: null,
		}),
	},
};

type ContractorType = 'legal' | 'individual' | null;

@Component({
	selector: 'ets-contractor-create-form',
	standalone: true,
	imports: [
		CommonModule,
		FormsModule,
		FormBaseComponent,
		ButtonModule,
		ButtonComponent,
		ContractorSearchInputComponent,
	],
	templateUrl: './contractor-create-form.component.html',
	styleUrl: './contractor-create-form.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContractorCreateFormComponent extends BaseGqlFormSignalsComponent<
	ContractorFormData,
	ContractorOutput,
	ContractorCreateInput,
	ContractorUpdateInput
> {
	// Сервисы
	private readonly logger = inject(LoggerService);
	private readonly companyService = inject(CompanyService);

	// Сигналы для управления состоянием
	protected readonly contractorType = signal<ContractorType>(null);
	protected readonly searchInn = signal<string>('');
	protected readonly showTypeSelection = signal(true); // Показывать ли блок выбора типа
	protected readonly selectedContractor = signal<ContractorOutput | null>(null);
	readonly onCreated = input<((created: ContractorOutput) => void) | undefined>(undefined);

	// Методы для извлечения данных с логированием ошибок
	private extractGetResponseWithLogging(response: GetContractorResponse): ContractorOutput {
		if (!response.contractor) {
			const error = new Error('Контрагент не найден');
			this.logger.error('Ошибка при извлечении данных контрагента:', error);
			throw error;
		}
		return response.contractor;
	}

	// Вычисляемая конфигурация формы в зависимости от типа
	protected override getConfig() {
		const type = this.contractorType();
		const baseConfig = type === 'legal' ? LegalEntityFormFullConfig : IndividualFormFullConfig;
		const baseFormToCreateInput = baseConfig.mapper.formToCreateInput;
		const baseFormToUpdateInput = baseConfig.mapper.formToUpdateInput;

		// Возвращаем конфигурацию с обёрткой для логирования
		return {
			...baseConfig,
			mapper: {
				...baseConfig.mapper,
				formToCreateInput: (form: ContractorFormData): ContractorCreateInput => {
					const baseInput = baseFormToCreateInput
						? baseFormToCreateInput(form)
						: ({} as ContractorCreateInput);
					return {
						...baseInput,
						clientId: this.getCurrentClientId() ?? undefined,
					};
				},
				formToUpdateInput: (form: ContractorFormData): ContractorUpdateInput => {
					const baseInput = baseFormToUpdateInput
						? baseFormToUpdateInput(form)
						: ({} as ContractorUpdateInput);
					return {
						...baseInput,
						id: form.id as number,
						clientId: this.getCurrentClientId() ?? undefined,
					};
				},
				extractGetResponse: (response: GetContractorResponse) =>
					this.extractGetResponseWithLogging(response),
			},
			hooks: {
				...baseConfig.hooks,
				onAfterCreate: async (created: ContractorFormData) => {
					if (created.id != null) {
						const createdOutput = {
							id: created.id,
							title: created.title ?? undefined,
							inn: created.inn ?? undefined,
							kpp: created.kpp ?? undefined,
							firstName: created.firstName ?? undefined,
							secondName: created.secondName ?? undefined,
							lastName: created.lastName ?? undefined,
							fullName: created.fullName ?? undefined,
							address: created.address ?? undefined,
							typeId: created.typeId ?? undefined,
							type: created.typeId ? ({ id: created.typeId } as never) : undefined,
						} as ContractorOutput;
						const clientId = this.getCurrentClientId();
						if (clientId != null) {
							this.companyService.addContractorToClient(clientId, createdOutput);
						}
						this.onCreated()?.(createdOutput);
						this.callback?.();
					}
				},
			},
		};
	}

	// Переключение типа контрагента
	selectContractorType(type: ContractorType): void {
		this.contractorType.set(type);
		const config = type === 'legal' ? LegalEntityFormFullConfig : IndividualFormFullConfig;
		this.formData.set(config.meta.emptyFormData());
		this.searchInn.set('');
		this.isFormReady.set(true);
		this.showTypeSelection.set(false); // Скрываем блок выбора типа
	}

	// Возврат к выбору типа контрагента
	resetTypeSelection(): void {
		this.contractorType.set(null);
		this.showTypeSelection.set(true);
		this.formData.set(null);
		this.searchInn.set('');
		this.isFormReady.set(false);
	}

	// Обработка выбора контрагента из компонента поиска
	onContractorSelectFromSearch(contractor: ContractorOutput): void {
		this.selectedContractor.set(contractor);
		this.searchInn.set(contractor.inn || contractor.title || '');
		// Синхронизируем данные выбранного контрагента в форму (для отправки при создании)
		this.formData.set({
			...this.formData(),
			inn: contractor.inn ?? null,
			title: contractor.title ?? null,
			kpp: contractor.kpp ?? null,
			fullName: contractor.fullName ?? null,
			address: contractor.address ?? null,
			typeId: contractor.typeId ?? contractor.type?.id ?? null,
		});
	}

	// Обработка очистки поля поиска
	onContractorClear(): void {
		this.selectedContractor.set(null);
		this.searchInn.set('');
	}

	// Создание контрагента из результата поиска (без автопереноса)
	async createAndLinkContractor(contractor?: ContractorOutput): Promise<void> {
		const targetContractor = contractor || this.selectedContractor();
		if (!targetContractor) return;
		try {
			const result = await this.apollo
				.mutate<CreateContractorResponse, { input: ContractorCreateInput }>({
					mutation: CREATE_CONTRACTOR,
					variables: {
						input: {
							clientId: this.getCurrentClientId() ?? undefined,
							inn: targetContractor.inn ?? undefined,
							title: targetContractor.title ?? undefined,
							kpp: targetContractor.kpp ?? undefined,
							fullName: targetContractor.fullName ?? undefined,
							address: targetContractor.address ?? undefined,
							typeId: targetContractor.typeId ?? targetContractor.type?.id ?? undefined,
						},
					},
					fetchPolicy: 'network-only',
				})
				.toPromise();
			if (result?.data?.createContractor?.id != null) {
				const clientId = this.getCurrentClientId();
				if (clientId != null) {
					this.companyService.addContractorToClient(clientId, result.data.createContractor);
				}
				this.onCreated()?.(result.data.createContractor);
				this.callback?.();
			}
		} catch (error) {
			this.logger.error('[ContractorCreateForm] create from search failed', error);
		}
	}

	private getCurrentClientId(): number | null {
		const props = this.componentProps as { clientId?: number; id?: number };
		return props?.clientId ?? null;
	}

	// Реакция на изменение ИИН для автоматического поиска и синхронизации с формой
	constructor() {
		super();

		// Синхронизация ИИН с данными формы для юридического лица
		effect(() => {
			const inn = this.searchInn();
			const type = this.contractorType();
			if (type === 'legal') {
				const currentData = untracked(() => this.formData());
				if (currentData?.inn !== inn) {
					const config = untracked(() => this.getConfig());
					untracked(() => {
						this.formData.set({
							...config.meta.emptyFormData(),
							inn: inn || null,
						});
					});
				}
			}
		});
	}
}
