import { TypedFormConfig } from '../form-base/form-builder.interface';
import { UserFormData } from './user-form.interface';
import {
	createFormConfig,
	createStringField,
	createNumberField,
	createBooleanField,
	createArrayField,
} from '../form-base/form-config.helper';
import {
	createHasuraConstraintField,
	createHasuraConstraintArrayField,
	setHasuraApolloClient,
	CALL_PROVIDERS_CONFIG,
	CUSTOMERS_CONFIG,
	PARTNERS_CONFIG,
	ROLES_CONFIG,
	SECTIONS_CONFIG,
} from '../form-base/form-hasura.helper';
import { ApolloClient } from '@apollo/client';

// eslint-disable-next-line unused-imports/no-unused-vars
let apolloClient: ApolloClient | null = null;

// Функция для установки Apollo Client
export function setApolloClient(client: ApolloClient): void {
	apolloClient = client;
	setHasuraApolloClient(client);
}

// Основная конфигурация формы пользователя
export const UserFormConfig: TypedFormConfig<UserFormData> = createFormConfig({
	id: createNumberField('ID', {
		hidden: true,
	}),
	name: createStringField('Имя', {
		placeholder: 'Введите имя пользователя',
		required: true,
		minLength: 2,
		maxLength: 30,
	}),
	name1c: createStringField('Имя 1С', {
		placeholder: 'Введите имя из 1С',
		required: false,
		maxLength: 100,
	}),
	secondName: createStringField('Отчество', {
		placeholder: 'Введите отчество',
		required: false,
		maxLength: 30,
	}),
	lastName: createStringField('Фамилия', {
		placeholder: 'Введите фамилию',
		required: false,
		maxLength: 30,
	}),
	active: createBooleanField('Активен', {
		placeholder: 'Пользователь активен',
		required: false,
	}),
	departmentId: createHasuraConstraintField('Подразделение', PARTNERS_CONFIG, {
		placeholder: 'Введите название',
		required: false,
	}),
	sectionId: createHasuraConstraintField('Секция', SECTIONS_CONFIG, {
		placeholder: 'Введите название',
		required: false,
	}),
	accountId: createHasuraConstraintField('Аккаунт', CUSTOMERS_CONFIG, {
		placeholder: 'Введите email аккаунта для поиска',
		required: false,
	}),
	email: createStringField('Email', {
		placeholder: 'example@domain.com',
		required: false,
		maxLength: 100,
		pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$',
	}),
	phoneWork: createStringField('Рабочий телефон', {
		placeholder: '+7 (000) 000-00-00',
		required: false,
		maxLength: 30,
	}),
	position: createStringField('Должность', {
		placeholder: 'Введите должность',
		required: false,
		maxLength: 100,
	}),
	showInListManager: createBooleanField('Показывать в списке менеджеров', {
		placeholder: 'Отображать в списке',
		required: false,
	}),
	showInMonitor: createBooleanField('Показывать в мониторе', {
		placeholder: 'Отображать в мониторе',
		required: false,
	}),
	showInContacts: createBooleanField('Показывать в контактах', {
		placeholder: 'Отображать в контактах',
		required: false,
	}),
	isFake: createBooleanField('Фейковый', {
		placeholder: 'Фейковый пользователь',
		required: false,
	}),
	userExts: createArrayField(
		'Добавочные номера',
		{
			id: createNumberField('ID', {
				hidden: true,
				required: false,
				defaultValue: null, // Изначально null, а не 0
			}),
			ext: createStringField('Номер', {
				placeholder: 'Введите добавочный номер',
				required: true,
				maxLength: 255,
			}),
			providerId: createHasuraConstraintField('Провайдер', CALL_PROVIDERS_CONFIG, {
				placeholder: 'Выберите провайдера',
				required: true,
			}),
		},
		{
			displayItemCallback: (item: { id?: number; ext: string; providerId: number }) =>
				`${item.ext || 'Без номера'}`,
		},
	),
	roles: createHasuraConstraintArrayField('Роли', ROLES_CONFIG, {
		placeholder: 'Выберите роли пользователя',
		required: false,
	}),
	accessDepartments: createHasuraConstraintArrayField('Доступ в подразделения', PARTNERS_CONFIG, {
		placeholder: 'Выберите подразделения доступа',
		required: false,
	}),
});
