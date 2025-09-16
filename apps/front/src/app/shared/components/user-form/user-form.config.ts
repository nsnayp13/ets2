import { TypedFormConfig } from '../form-base/form-builder.interface';
import { UserFormData, UserExtData } from './user-form.interface';
import {
	createFormConfig,
	createStringField,
	createNumberField,
	createBooleanField,
	createArrayField,
	createCallbackConstraintField,
} from '../form-base/form-config.helper';
import { USERS_SEARCH_GQL_CONFIG, USER_BY_ID_GQL_CONFIG, UsersResponse } from './user.graphql';
import { ApolloClient } from '@apollo/client';

// Получаем Apollo Client из DI
let apolloClient: ApolloClient | null = null;

// Функция для установки Apollo Client
export function setApolloClient(client: ApolloClient): void {
	apolloClient = client;
}

// Callback-функция для поиска пользователей
const searchUsersCallback = async (
	searchTerm: string,
): Promise<{ value: string | number; label: string }[]> => {
	if (!apolloClient) {
		return [];
	}

	const result = await apolloClient.query({
		query: USERS_SEARCH_GQL_CONFIG.searchQuery,
		variables: USERS_SEARCH_GQL_CONFIG.searchVariables(searchTerm),
		fetchPolicy: 'network-only',
	});

	const users = USERS_SEARCH_GQL_CONFIG.dataMapper(result.data as UsersResponse);
	return users;
};

// Callback-функция для получения пользователя по ID
const getUserByIdCallback = async (
	userId: string | number,
): Promise<{ value: string | number; label: string }[]> => {
	if (!apolloClient) {
		return [];
	}

	const numericId = typeof userId === 'string' ? parseInt(userId, 10) : userId;

	const result = await apolloClient.query({
		query: USER_BY_ID_GQL_CONFIG.query,
		variables: { id: numericId },
		fetchPolicy: 'network-only',
	});

	const users = USER_BY_ID_GQL_CONFIG.dataMapper(result.data as UsersResponse);
	return users;
};

// Конфигурация для элемента массива user_exts
export const UserExtFormConfig: TypedFormConfig<UserExtData> = createFormConfig({
	id: createNumberField('ID', { disabled: true }),
	ext: createStringField('Расширение', {
		placeholder: 'Введите расширение',
		required: true,
		minLength: 1,
		maxLength: 50,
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
	partner_id: createCallbackConstraintField('Партнер', searchUsersCallback, getUserByIdCallback, {
		placeholder: 'Введите имя пользователя для поиска',
		required: false,
		minSearchLength: 1,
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
	}),
});
