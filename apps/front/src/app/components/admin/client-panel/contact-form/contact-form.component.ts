import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BaseGqlFormComponent } from '../../../../shared/components/base-gql-form/base-gql-form.component';
import { PhoneEmailValidationService } from '../services/phone-email-validation.service';
import { FormBaseComponent } from '../../../../shared/components/form-base/form-base.component';
import { ContactOutput } from '@common/back-gql/graphql';
import { GqlFormConfig } from '../../../../shared/components/base-gql-form/base-gql-form.config';
import {
	createArrayField,
	createBooleanField,
	createFormConfig,
	createNumberField,
	createStringField,
} from '../../../../shared/components/form-base/form-config.helper';
import { TypedFormConfig } from '../../../../shared/components/form-base/form-builder.interface';
import {
	GET_CONTACT,
	CREATE_CONTACT,
	GetContactResponse,
	CreateContactResponse,
} from './contact-form.graphql';
import { TabbedComponent, TabConfig } from '../tabs-config.interface';
import { PhoneFormatPipe } from '../../../../shared/pipes/phone-format.pipe';

// Интерфейс для телефонов контакта
export interface ContactPhoneData {
	id?: number | null;
	phoneNumber?: string | null;
	ext?: string | null;
}

// Интерфейс данных формы контакта
export interface ContactFormData {
	id?: number | null;
	/** Передаётся из дерева при создании контакта для клиента */
	clientId?: number | null;
	name?: string | null;
	secondName?: string | null;
	lastName?: string | null;
	position?: string | null;
	enabled?: boolean | null;
	phones?: ContactPhoneData[];
}

// Конфигурация полей формы
const ContactFormFieldsConfig: TypedFormConfig<ContactFormData> = createFormConfig({
	id: createNumberField('ID', {
		hidden: true,
	}),
	clientId: createNumberField('Client ID', {
		hidden: true,
	}),
	name: createStringField('Имя', {
		placeholder: 'Введите имя',
		required: false,
		maxLength: 100,
	}),
	secondName: createStringField('Отчество', {
		placeholder: 'Введите отчество',
		required: false,
		maxLength: 100,
	}),
	lastName: createStringField('Фамилия', {
		placeholder: 'Введите фамилию',
		required: false,
		maxLength: 100,
	}),
	position: createStringField('Должность', {
		placeholder: 'Введите должность',
		required: false,
		maxLength: 150,
	}),
	enabled: createBooleanField('Активен', {
		placeholder: 'Контакт активен',
		required: false,
	}),
	phones: createArrayField<ContactPhoneData>(
		'Телефоны',
		{
			id: createNumberField('ID', {
				hidden: true,
				required: false,
				defaultValue: null,
			}),
			phoneNumber: createStringField('Номер телефона', {
				placeholder: 'Введите номер телефона',
				required: false,
				maxLength: 50,
			}),
			ext: createStringField('Добавочный номер', {
				placeholder: 'Введите добавочный номер',
				required: false,
				maxLength: 20,
			}),
		},
		{
			displayItemCallback: (item: ContactPhoneData) => {
				const phonePipe = new PhoneFormatPipe();
				const formattedPhone = item.phoneNumber
					? phonePipe.transform(item.phoneNumber)
					: 'Без номера';
				return `${formattedPhone}${item.ext ? ` (${item.ext})` : ''}`;
			},
		},
	),
});

/** Input для создания контакта (совпадает с формой + clientId) */
type ContactCreateInput = {
	clientId: number;
	name?: string | null;
	secondName?: string | null;
	lastName?: string | null;
	position?: string | null;
	enabled?: boolean | null;
	phones?: { phoneNumber?: string | null; ext?: string | null }[];
};

// Полная конфигурация формы с GQL запросами и мапперами
const ContactFormFullConfig: GqlFormConfig<
	ContactFormData,
	ContactOutput,
	ContactCreateInput,
	never // Update не поддерживается (пока)
> = {
	formConfig: ContactFormFieldsConfig,
	gql: {
		get: GET_CONTACT,
		create: CREATE_CONTACT,
	},
	mapper: {
		backendToForm: (backend: ContactOutput): ContactFormData => ({
			id: backend.id,
			name: backend.name ?? null,
			secondName: backend.secondName ?? null,
			lastName: backend.lastName ?? null,
			position: backend.position ?? null,
			enabled: backend.enabled ?? true,
			phones:
				backend.phones?.map(phone => ({
					id: phone.id,
					phoneNumber: phone.phoneNumber ?? null,
					ext: phone.ext ?? null,
				})) ?? [],
		}),
		formToCreateInput: (form: ContactFormData): ContactCreateInput => {
			if (form.clientId == null) {
				throw new Error('clientId обязателен для создания контакта');
			}
			return {
				clientId: form.clientId,
				name: form.name ?? undefined,
				secondName: form.secondName ?? undefined,
				lastName: form.lastName ?? undefined,
				position: form.position ?? undefined,
				enabled: form.enabled ?? undefined,
				phones:
					form.phones?.map(p => ({
						phoneNumber: p.phoneNumber ?? undefined,
						ext: p.ext ?? undefined,
					})) ?? [],
			};
		},
		formToUpdateInput: (_form: ContactFormData): never => {
			throw new Error('Обновление контакта пока не поддерживается');
		},
		extractGetResponse: (response: GetContactResponse): ContactOutput => {
			if (!response.contact) {
				throw new Error('Контакт не найден');
			}
			return response.contact;
		},
		extractCreateResponse: (response: CreateContactResponse): ContactOutput =>
			response.createContact,
		extractUpdateResponse: (): never => {
			throw new Error('Обновление контакта пока не поддерживается');
		},
	},
	meta: {
		entityName: 'контакт',
		loadingMessage: 'Загрузка данных контакта...',
		canCreate: true,
		emptyFormData: (): ContactFormData => ({
			clientId: null,
			name: null,
			secondName: null,
			lastName: null,
			position: null,
			enabled: true,
			phones: [],
		}),
	},
};

@Component({
	selector: 'ets-contact-form',
	standalone: true,
	imports: [CommonModule, FormBaseComponent],
	templateUrl: './contact-form.component.html',
	styleUrl: './contact-form.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContactFormComponent
	extends BaseGqlFormComponent<ContactFormData, ContactOutput, ContactCreateInput, never>
	implements TabbedComponent, OnInit
{
	private readonly phoneEmailValidation = inject(PhoneEmailValidationService);

	constructor() {
		super();
	}

	override ngOnInit(): void {
		super.ngOnInit();
		// При открытии формы создания контакта (clientId из дерева, id нет) подставляем clientId в форму
		const props = this.componentProps as { id?: number; clientId?: number } | undefined;
		if (props?.clientId != null && props?.id == null) {
			this.formData.update(d => (d ? { ...d, clientId: props.clientId! } : d));
		}
	}

	getTabsConfig(): TabConfig[] | null {
		// По умолчанию только один таб "Информация"
		return null;
	}

	protected override getConfig(): GqlFormConfig<
		ContactFormData,
		ContactOutput,
		ContactCreateInput,
		never
	> {
		const base = ContactFormFullConfig;
		const phonesField = base.formConfig['phones'];
		if (!phonesField) {
			return base;
		}
		const arrayConfig = phonesField.arrayConfig;
		if (!arrayConfig || !('itemFormConfig' in arrayConfig)) {
			return base;
		}
		const itemFormConfig = arrayConfig.itemFormConfig;
		const phoneNumberField = itemFormConfig['phoneNumber'];
		if (!phoneNumberField) {
			return base;
		}
		return {
			...base,
			formConfig: {
				...base.formConfig,
				phones: {
					...phonesField,
					arrayConfig: {
						...arrayConfig,
						itemFormConfig: {
							...itemFormConfig,
							phoneNumber: {
								...phoneNumberField,
								asyncValidators: [
									this.phoneEmailValidation.phoneTakenValidator(
										() => this.formData()?.id ?? null,
									),
								],
							},
						},
					},
				},
			},
		} as GqlFormConfig<
			ContactFormData,
			ContactOutput,
			ContactCreateInput,
			never
		>;
	}
}
