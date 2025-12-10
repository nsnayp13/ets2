import { AccountFormData } from './account-form.interface';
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

// Основная конфигурация формы аккаунта
export const AccountFormConfig: TypedFormConfig<AccountFormData> = createFormConfig({
	id: createNumberField('ID', {
		hidden: true,
	}),
	email: createStringField('Email', {
		placeholder: 'Введите Email аккаунта',
		required: true,
		minLength: 2,
		maxLength: 150,
		pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$',
	}),
	phone: createStringField('Телефон при регистрации', {
		placeholder: 'Введите телефон',
		required: false,
		maxLength: 20,
	}),
	name: createStringField('Имя', {
		placeholder: 'Введите имя',
		required: false,
		maxLength: 150,
	}),
	secondName: createStringField('Отчество', {
		placeholder: 'Введите отчество',
		required: false,
		maxLength: 150,
	}),
	lastName: createStringField('Фамилия', {
		placeholder: 'Введите фамилию',
		required: false,
		maxLength: 150,
	}),
	active: createBooleanField('Доступ на сайт', {
		placeholder: 'Аккаунт активен',
		required: false,
	}),
	apiEnabled: createBooleanField('Доступ к API', {
		placeholder: 'Доступ к API включен',
		required: false,
	}),
	complexEnabled: createBooleanField('Доступ к комплексным заменам', {
		placeholder: 'Доступ к комплексным заменам включен',
		required: false,
	}),
	hideCheap: createBooleanField('Скрывать дешевые товары', {
		placeholder: 'Скрывать дешевые товары',
		required: false,
	}),
	hideCheapValue: createNumberField('Порог скрытия дешевых товаров', {
		placeholder: 'Введите сумму',
		required: false,
	}),
	maxHitCount: createNumberField('Максимальное количество запросов', {
		placeholder: 'Введите количество',
		required: false,
	}),
	minOrderSum: createNumberField('Минимальная сумма заказа', {
		placeholder: 'Введите сумму',
		required: false,
	}),
	branchId: createHasuraConstraintField('Подразделение', PARTNERS_CONFIG, {
		placeholder: 'Выберите подразделение',
		required: false,
	}),
	contractorDefaultId: createHasuraConstraintField(
		'Контрагент для заказов по умолчанию',
		PARTNERS_CONFIG,
		{
			placeholder: 'Выберите контрагента',
			required: false,
		},
	),
});
