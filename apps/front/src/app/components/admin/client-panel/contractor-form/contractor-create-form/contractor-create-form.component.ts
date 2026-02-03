import {
	ChangeDetectionStrategy,
	Component,
	effect,
	inject,
	signal,
	untracked,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { LoggerService } from '../../../../../core/services/logger.service';

import {
	CREATE_CONTRACTOR,
	CreateContractorResponse,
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
	never
> = {
	formConfig: LegalEntityFormFieldsConfig,
	gql: {
		get: GET_CONTRACTOR,
		create: CREATE_CONTRACTOR,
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
		formToUpdateInput: undefined,
		extractUpdateResponse: undefined,
	},
	meta: {
		entityName: 'контрагент',
		loadingMessage: 'Загрузка данных контрагента...',
		canCreate: true,
		canUpdate: false,
		canDelete: false,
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
	never
> = {
	formConfig: IndividualFormFieldsConfig,
	gql: {
		get: GET_CONTRACTOR,
		create: CREATE_CONTRACTOR,
	},
	mapper: {
		backendToForm: (backend: ContractorOutput): ContractorFormData => ({
			id: backend.id ?? null,
			code1c: backend.code1c ?? null,
			firstName: backend.firstName ?? null,
			secondName: backend.secondName ?? null,
			lastName: backend.lastName ?? null,
		}),

		formToCreateInput: (form: ContractorFormData): ContractorCreateInput => ({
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
		formToUpdateInput: undefined,
		extractUpdateResponse: undefined,
	},
	meta: {
		entityName: 'контрагент',
		loadingMessage: 'Загрузка данных контрагента...',
		canCreate: true,
		canUpdate: false,
		canDelete: false,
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
	never
> {
	// Сервисы
	private readonly logger = inject(LoggerService);

	// Сигналы для управления состоянием
	protected readonly contractorType = signal<ContractorType>(null);
	protected readonly searchInn = signal<string>('');
	protected readonly showTypeSelection = signal(true); // Показывать ли блок выбора типа
	protected readonly selectedContractor = signal<ContractorOutput | null>(null);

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

		// Возвращаем конфигурацию с обёрткой для логирования
		return {
			...baseConfig,
			mapper: {
				...baseConfig.mapper,
				extractGetResponse: (response: GetContractorResponse) =>
					this.extractGetResponseWithLogging(response),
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

	// Создание и связывание контрагента
	async createAndLinkContractor(contractor?: ContractorOutput): Promise<void> {
		const targetContractor = contractor || this.selectedContractor();
		if (!targetContractor) {
			return;
		}

		// TODO: Реализовать логику создания и связывания контрагента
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
