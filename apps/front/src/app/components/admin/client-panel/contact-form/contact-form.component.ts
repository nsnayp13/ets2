import {
	ChangeDetectionStrategy,
	Component,
	inject,
	OnChanges,
	OnInit,
	SimpleChanges,
} from '@angular/core';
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
	UPDATE_CONTACT,
	GetContactResponse,
	CreateContactResponse,
	UpdateContactResponse,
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

function normalizeOptionalText(value: string | null | undefined): string | undefined {
	if (value == null) return undefined;
	const trimmed = String(value).trim();
	return trimmed === '' ? undefined : trimmed;
}

function mapPhonesForMutation(
	phones: ContactPhoneData[] | undefined,
	_fallbackPhones: ContactPhoneData[] | undefined,
): Array<{ phoneNumber?: string | null; ext?: string | null }> {
	const source = phones ?? [];

	return source
		.map(p => {
			const phoneNumber = normalizeOptionalText(p.phoneNumber);
			const ext = normalizeOptionalText(p.ext);
			return {
				phoneNumber: phoneNumber ?? null,
				ext: ext ?? null,
			};
		})
		.filter(p => p.phoneNumber != null);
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
				maxLength: 20,
				pattern: '^[0-9]*$',
			}),
			ext: createStringField('Добавочный номер', {
				placeholder: 'Введите добавочный номер',
				required: false,
				maxLength: 20,
				pattern: '^[0-9]*$',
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

type ContactUpdateInput = {
	id: number;
	clientId?: number;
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
	ContactUpdateInput
> = {
	formConfig: ContactFormFieldsConfig,
	gql: {
		get: GET_CONTACT,
		create: CREATE_CONTACT,
		update: UPDATE_CONTACT,
	},
	mapper: {
		backendToForm: (backend: ContactOutput): ContactFormData => ({
			id: backend.id,
			clientId: backend.client?.id ?? null,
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
				phones: mapPhonesForMutation(form.phones, undefined),
			};
		},
		formToUpdateInput: (form: ContactFormData): ContactUpdateInput => {
			if (form.id == null) {
				throw new Error('id обязателен для сохранения контакта');
			}
			return {
				id: form.id,
				clientId: form.clientId ?? undefined,
				name: form.name ?? undefined,
				secondName: form.secondName ?? undefined,
				lastName: form.lastName ?? undefined,
				position: form.position ?? undefined,
				enabled: form.enabled ?? undefined,
				phones: mapPhonesForMutation(form.phones, undefined),
			};
		},
		extractGetResponse: (response: GetContactResponse): ContactOutput => {
			if (!response.contact) {
				throw new Error('Контакт не найден');
			}
			return response.contact;
		},
		extractCreateResponse: (response: CreateContactResponse): ContactOutput =>
			response.createContact,
		extractUpdateResponse: (response: UpdateContactResponse): ContactOutput =>
			response.updateContact,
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
	extends BaseGqlFormComponent<
		ContactFormData,
		ContactOutput,
		ContactCreateInput,
		ContactUpdateInput
	>
	implements TabbedComponent, OnInit, OnChanges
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
			this.formData.update(d => ({
				...(d ?? ContactFormFullConfig.meta.emptyFormData()),
				clientId: props.clientId!,
			}));
		}
	}

	override ngOnChanges(changes: SimpleChanges): void {
		super.ngOnChanges(changes);

		if (!changes['componentProps']) {
			return;
		}

		const props = this.componentProps as { id?: number; clientId?: number } | undefined;
		// При переключении из открытого контакта в CONTACT_CREATE гарантированно
		// проставляем clientId в новую пустую форму.
		if (props?.clientId != null && props?.id == null) {
			this.formData.update(d => ({
				...(d ?? ContactFormFullConfig.meta.emptyFormData()),
				clientId: props.clientId!,
			}));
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
		ContactUpdateInput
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
		const fallbackClientId =
			(this.formData()?.clientId as number | null | undefined) ??
			((this.componentProps as { clientId?: number } | undefined)?.clientId ?? null);
		const currentData = this.formData();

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
			mapper: {
				...base.mapper,
				formToUpdateInput: (form: ContactFormData): ContactUpdateInput => {
					const merged: ContactFormData = {
						...(currentData ?? {}),
						...form,
					};
					const resolvedId = merged.id ?? currentData?.id ?? null;
					if (resolvedId == null) {
						throw new Error('id обязателен для сохранения контакта');
					}
					return {
						id: resolvedId,
						clientId: merged.clientId ?? fallbackClientId ?? undefined,
						name: merged.name ?? undefined,
						secondName: merged.secondName ?? undefined,
						lastName: merged.lastName ?? undefined,
						position: merged.position ?? undefined,
						enabled: merged.enabled ?? undefined,
						phones: mapPhonesForMutation(merged.phones, currentData?.phones),
					};
				},
			},
		} as GqlFormConfig<
			ContactFormData,
			ContactOutput,
			ContactCreateInput,
			ContactUpdateInput
		>;
	}
}
