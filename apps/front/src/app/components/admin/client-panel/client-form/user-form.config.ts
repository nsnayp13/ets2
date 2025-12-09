import { AccountFormData } from './user-form.interface';
import {
	createBooleanField,
	createFormConfig,
	createNumberField,
	createStringField,
} from '../../../../shared/components/form-base/form-config.helper';

import { ApolloClient } from '@apollo/client';
import { TypedFormConfig } from '../../../../shared/components/form-base/form-builder.interface';
import {
	createHasuraConstraintField,
	PARTNERS_CONFIG,
	setHasuraApolloClient,
} from '../../../../shared/components/form-base/form-hasura.helper';

// eslint-disable-next-line unused-imports/no-unused-vars
let apolloClient: ApolloClient | null = null;

// Функция для установки Apollo Client
export function setApolloClient(client: ApolloClient): void {
	apolloClient = client;
	setHasuraApolloClient(client);
}

// Основная конфигурация формы пользователя
export const UserFormConfig: TypedFormConfig<AccountFormData> = createFormConfig({
	id: createNumberField('ID', {
		hidden: true,
	}),
	email: createStringField('Email', {
		placeholder: 'Введите Email пользователя',
		required: true,
		minLength: 2,
		maxLength: 30,
	}),
	phone: createStringField('Телефон при регистрации', {
		placeholder: 'Введите телефон',
		required: false,
		maxLength: 30,
	}),
	name: createStringField('Имя', {
		placeholder: 'Введите имя',
		required: false,
		maxLength: 30,
	}),
	lastName: createStringField('Фамилия', {
		placeholder: 'Введите фамилию',
		required: false,
		maxLength: 30,
	}),
	active: createBooleanField('Доступ на сайт', {
		placeholder: 'Пользователь активен',
		required: false,
	}),
	apiEnabled: createBooleanField('Доступ к API', {
		placeholder: 'Пользователь активен',
		required: false,
	}),
	complexEnabled: createBooleanField('Доступ к комплексным заменам', {
		placeholder: 'Введите название',
		required: false,
	}),
	minOrderSum: createStringField('Минимальная сумма заказа', {
		placeholder: 'Введите должность',
		required: false,
		maxLength: 100,
	}),
	contractorDefault: createHasuraConstraintField(
		'Контрагент для заказов по умолчанию',
		PARTNERS_CONFIG,
		{
			placeholder: 'Введите название',
			required: false,
		},
	),
});
