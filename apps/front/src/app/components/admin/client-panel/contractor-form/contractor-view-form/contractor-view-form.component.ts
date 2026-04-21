import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';

import {
	GET_CONTRACTOR,
	UPDATE_CONTRACTOR,
	UpdateContractorResponse,
	GetContractorResponse,
} from '../contractor-form.graphql';
import { ContractorFormData } from '../contractor-form.component';
import {
	createFormConfig,
	createNumberField,
	createStringField,
} from '../../../../../shared/components/form-base/form-config.helper';
import { TypedFormConfig } from '../../../../../shared/components/form-base/form-builder.interface';
import { GqlFormConfig } from '../../../../../shared/components/base-gql-form/base-gql-form.config';
import { ContractorCreateInput, ContractorOutput } from '@common/back-gql/graphql';
import { FormBaseComponent } from '../../../../../shared/components/form-base/form-base.component';
import { BaseGqlFormSignalsComponent } from '../../../../../shared/components/base-gql-form/base-gql-form-signals.component';

type ContractorUpdateInput = ContractorCreateInput & { id: number };

const INDIVIDUAL_TYPE_ID = 3;

function isIndividualContractor(data: ContractorFormData | null): boolean {
	return (
		data?.typeId === INDIVIDUAL_TYPE_ID ||
		!!(data?.firstName?.trim() || data?.lastName?.trim() || data?.secondName?.trim())
	);
}

function createContractorFormFieldsConfig(
	data: ContractorFormData | null,
): TypedFormConfig<ContractorFormData> {
	const isIndividual = isIndividualContractor(data);

	return createFormConfig({
		id: createNumberField('ID', {
			hidden: true,
		}),
		title: createStringField('Название', {
			placeholder: 'Введите название',
			required: isIndividual,
			maxLength: 255,
		}),
		inn: createStringField('ИНН', {
			placeholder: 'Введите ИНН',
			required: !isIndividual,
			maxLength: 20,
		}),
		kpp: createStringField('КПП', {
			placeholder: 'Введите КПП',
			required: false,
			maxLength: 30,
		}),
		code1c: createStringField('Код 1С', {
			placeholder: 'Введите код 1С',
			required: false,
			maxLength: 8,
		}),
		uid1c: createStringField('UID 1С', {
			placeholder: 'Введите UID 1С',
			required: false,
		}),
		firstName: createStringField('Имя', {
			placeholder: 'Введите имя',
			required: isIndividual,
			maxLength: 255,
		}),
		secondName: createStringField('Отчество', {
			placeholder: 'Введите отчество',
			required: isIndividual,
			maxLength: 255,
		}),
		lastName: createStringField('Фамилия', {
			placeholder: 'Введите фамилию',
			required: isIndividual,
			maxLength: 255,
		}),
		fullName: createStringField('Полное имя', {
			placeholder: 'Введите полное имя',
			required: false,
			maxLength: 255,
		}),
		typeId: createNumberField('Тип контрагента', {
			placeholder: 'Введите ID типа',
			required: false,
		}),
	});
}

// Полная конфигурация формы для просмотра/редактирования (используется когда есть ID)
const ViewFormFullConfig: GqlFormConfig<
	ContractorFormData,
	ContractorOutput,
	ContractorCreateInput,
	ContractorUpdateInput
> = {
	formConfig: createContractorFormFieldsConfig(null),
	gql: {
		get: GET_CONTRACTOR,
		update: UPDATE_CONTRACTOR,
	},
	mapper: {
		backendToForm: (backend: ContractorOutput): ContractorFormData => ({
			id: backend.id ?? null,
			title: backend.title ?? null,
			inn: backend.inn ?? null,
			kpp: backend.kpp ?? null,
			code1c: backend.code1c ?? null,
			uid1c: backend.uid1c ?? null,
			firstName: backend.firstName ?? null,
			secondName: backend.secondName ?? null,
			lastName: backend.lastName ?? null,
			fullName: backend.fullName ?? null,
			typeId: backend.typeId ?? null,
		}),

		extractGetResponse: (response: GetContractorResponse): ContractorOutput => {
			if (!response.contractor) {
				throw new Error('Контрагент не найден');
			}
			return response.contractor;
		},
		formToUpdateInput: (form: ContractorFormData): ContractorUpdateInput => ({
			id: form.id as number,
			title: form.title ?? undefined,
			inn: form.inn ?? undefined,
			kpp: form.kpp ?? undefined,
			uid1c: form.uid1c ?? undefined,
			firstName: form.firstName ?? undefined,
			secondName: form.secondName ?? undefined,
			lastName: form.lastName ?? undefined,
			fullName: form.fullName ?? undefined,
			typeId: form.typeId ?? undefined,
		}),
		extractUpdateResponse: (response: UpdateContractorResponse): ContractorOutput =>
			response.updateContractor,
	},
	meta: {
		entityName: 'контрагент',
		loadingMessage: 'Загрузка данных контрагента...',
		canCreate: false,
		canUpdate: true,
		canDelete: false,
		emptyFormData: (): ContractorFormData => ({
			title: null,
			inn: null,
			kpp: null,
			code1c: null,
			uid1c: null,
			firstName: null,
			secondName: null,
			lastName: null,
			fullName: null,
			typeId: null,
		}),
	},
};

@Component({
	selector: 'ets-contractor-view-form',
	standalone: true,
	imports: [CommonModule, FormBaseComponent],
	templateUrl: './contractor-view-form.component.html',
	styleUrl: './contractor-view-form.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContractorViewFormComponent extends BaseGqlFormSignalsComponent<
	ContractorFormData,
	ContractorOutput,
	ContractorCreateInput,
	ContractorUpdateInput
> {
	protected override getConfig() {
		const current = this.formData();
		return {
			...ViewFormFullConfig,
			formConfig: createContractorFormFieldsConfig(current),
			mapper: {
				...ViewFormFullConfig.mapper,
				// Для updateEntity base-класс передает только valuesChanges + id.
				// Здесь дополняем недостающие поля текущими значениями формы,
				// чтобы create-мутатор получил полный payload.
				formToUpdateInput: (form: ContractorFormData): ContractorUpdateInput => {
					const merged: ContractorFormData = {
						...(current ?? {}),
						...form,
					};
					return {
						id: merged.id as number,
						title: merged.title ?? undefined,
						inn: merged.inn ?? undefined,
						kpp: merged.kpp ?? undefined,
						uid1c: merged.uid1c ?? undefined,
						firstName: merged.firstName ?? undefined,
						secondName: merged.secondName ?? undefined,
						lastName: merged.lastName ?? undefined,
						fullName: merged.fullName ?? undefined,
						typeId: merged.typeId ?? undefined,
					};
				},
			},
		};
	}
}
