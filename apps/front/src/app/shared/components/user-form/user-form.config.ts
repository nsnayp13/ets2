import { TypedFormConfig } from '../form-base/form-builder.interface';
import { UserFormData, UserExtData } from './user-form.interface';
import {
	createFormConfig,
	createStringField,
	createNumberField,
	createBooleanField,
	createArrayField,
} from '../form-base/form-config.helper';
import {
	setHasuraApolloClient,
	createHasuraConstraintField,
	PARTNERS_CONFIG,
	CALL_PROVIDERS_CONFIG,
} from '../form-base/form-hasura.helper';
import { ApolloClient } from '@apollo/client';

// Функция для установки Apollo Client
export function setApolloClient(client: ApolloClient): void {
	setHasuraApolloClient(client);
}

// Удален старый callback - заменен на Hasura хелпер

// Конфигурация для элемента массива user_exts
export const UserExtFormConfig: TypedFormConfig<UserExtData> = createFormConfig({
	id: createNumberField('ID', { disabled: true }),
	ext: createStringField('Расширение', {
		placeholder: 'Введите расширение',
		required: true,
		minLength: 1,
		maxLength: 50,
	}),
	provider_id: createHasuraConstraintField('Провайдер', CALL_PROVIDERS_CONFIG, {
		placeholder: 'Выберите провайдера',
		required: false,
	}),
});

// Основная конфигурация формы пользователя
export const UserFormConfig: TypedFormConfig<UserFormData> = createFormConfig({
	id: createNumberField('ID', { disabled: true }),
	name: createStringField('Имя', {
		placeholder: 'Введите имя',
		required: true,
		minLength: 2,
		maxLength: 100,
	}),
	last_name: createStringField('Фамилия', {
		placeholder: 'Введите фамилию',
		required: true,
		minLength: 2,
		maxLength: 100,
	}),
	partner_id: createHasuraConstraintField('Партнер', PARTNERS_CONFIG, {
		placeholder: 'Введите название партнера для поиска',
		required: false,
	}),
	position: createStringField('Должность', {
		placeholder: 'Введите должность',
		required: false,
		minLength: 2,
		maxLength: 100,
	}),
	active: createBooleanField('Активен', {
		required: false,
	}),
	user_exts: createArrayField('Расширения пользователя', UserExtFormConfig, {
		placeholder: 'Добавить расширение',
		required: false,
		displayItemCallback: (item: UserExtData) => item.ext || 'Без расширения',
	}),
});
