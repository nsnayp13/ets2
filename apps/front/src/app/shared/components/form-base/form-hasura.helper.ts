import { ApolloClient, gql } from '@apollo/client';
import { FormFieldConfig } from './form-builder.interface';
import { createFieldConfig } from './form-config.helper';
import { Apollo } from 'apollo-angular';
import {
	GET_DEPARTMENTS_QUERY,
	GET_DEPARTMENT_BY_ID_QUERY,
	DepartmentsResponse,
	DepartmentByIdResponse,
} from '../../graphql/departments/departments.query';
import {
	GET_USERS_CONSTRAINT_QUERY,
	GET_USER_BY_ID_CONSTRAINT_QUERY,
	UsersConstraintResponse,
	UserByIdConstraintResponse,
} from '../../graphql/users/users-constraint.query';
import {
	GET_ACCOUNTS_CONSTRAINT_QUERY,
	GET_ACCOUNT_BY_ID_CONSTRAINT_QUERY,
	AccountsConstraintResponse,
	AccountByIdConstraintResponse,
} from '../../graphql/accounts/accounts-constraint.query';
import { GET_ROLES_QUERY, RolesResponse } from '../../graphql/roles/roles.query';
import {
	GET_SECTIONS_QUERY,
	GET_SECTION_BY_ID_QUERY,
	SectionsResponse,
	SectionByIdResponse,
} from '../../graphql/sections/sections.query';
import {
	GET_TYPE_SERVICES_QUERY,
	TypeServicesResponse,
} from '../../graphql/type-services/type-services.query';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

// Глобальный Apollo Client для Hasura
let apolloClient: ApolloClient | null = null;

// Глобальный Apollo Client для бекенда
let backendApollo: Apollo | null = null;

/** Текущий accountId для constraint контрагентов по аккаунту (форма аккаунта задаёт при загрузке) */
let currentAccountIdForContractors: number | undefined;

/**
 * Устанавливает текущий accountId для загрузки контрагентов клиента этого аккаунта.
 * Вызывается из формы аккаунта при backendToForm.
 */
export function setCurrentAccountIdForContractors(accountId: number | undefined): void {
	currentAccountIdForContractors = accountId;
}

/**
 * Устанавливает Apollo Client для использования в Hasura хелперах
 */
export function setHasuraApolloClient(client: ApolloClient): void {
	apolloClient = client;
}

/**
 * Устанавливает Apollo Client для использования в бекенд хелперах
 */
export function setBackendApolloClient(client: Apollo): void {
	backendApollo = client;
}

/**
 * Конфигурация для Hasura constraint поля
 */
export interface HasuraConstraintConfig {
	tableName: string; // Название таблицы в Hasura
	valueField: string; // Поле для значения (обычно 'id')
	valueFieldType?: string; // Тип поля значения в GraphQL (по умолчанию 'Int')
	labelField: string; // Поле для отображения (обычно 'name' или 'title')
	searchFields: string[]; // Поля для поиска (например, ['name', 'title'])
	orderBy?: { [field: string]: 'asc' | 'desc' }; // Сортировка
	limit?: number; // Лимит результатов (по умолчанию 20)
	where?: Any; // Дополнительные условия where
	preload?: boolean; // Предзагружать все данные вместо поиска
}

/**
 * Создает универсальное Hasura constraint поле с поиском или предзагрузкой
 */
export function createHasuraConstraintField(
	label: string,
	config: HasuraConstraintConfig,
	fieldConfig: Partial<FormFieldConfig> = {},
): FormFieldConfig {
	// Если включена предзагрузка, загружаем все данные
	const loadDataCallback = async (searchTerm = '') => {
		if (!apolloClient) {
			//console.warn('Apollo client not set for Hasura helper');
			return [];
		}

		let whereCondition = config.where || {};

		// Если есть поисковый термин и это не режим предзагрузки
		if (searchTerm && !config.preload) {
			const searchConditions = config.searchFields.map(field => ({
				[field]: { _ilike: `%${searchTerm}%` },
			}));
			whereCondition = {
				_or: searchConditions,
				...config.where,
			};
		}

		const tableName = config.tableName;
		const query = gql`
			query Load${tableName.replace(/_/g, '')}($where: ${tableName}_bool_exp, $limit: Int!, $orderBy: [${tableName}_order_by!]) {
				${tableName}(where: $where, limit: $limit, order_by: $orderBy) {
					${config.valueField}
					${config.labelField}
				}
			}
		`;

		try {
			const result = await apolloClient.query({
				query,
				variables: {
					where: whereCondition,
					limit: config.limit || (config.preload ? 100 : 20),
					orderBy: config.orderBy || { [config.labelField]: 'asc' },
				},
				fetchPolicy: config.preload ? 'cache-first' : 'network-only',
			});

			return result.data[config.tableName].map((item: Any) => ({
				value: item[config.valueField],
				label: item[config.labelField],
			}));
			// eslint-disable-next-line unused-imports/no-unused-vars
		} catch (error) {
			//console.error(`Error loading ${config.tableName}:`, error);
			return [];
		}
	};

	const searchCallback = async (searchTerm: string) => {
		return loadDataCallback(searchTerm);
	};

	const getByIdCallback = async (id: string | number) => {
		if (!apolloClient) {
			//console.warn('Apollo client not set for Hasura helper');
			return [];
		}

		// Определяем тип для GraphQL переменной
		const valueType = config.valueFieldType || 'Int';
		// Преобразуем в нужный тип
		const numericId = typeof id === 'string' ? parseInt(id, 10) : id;

		// Создаем GraphQL запрос для получения по ID
		const tableName = config.tableName;
		const query = gql`
			query Get${tableName.replace(/_/g, '')}ById($id: ${valueType}!) {
				${tableName}(where: { ${config.valueField}: { _eq: $id } }) {
					${config.valueField}
					${config.labelField}
				}
			}
		`;

		try {
			const result = await apolloClient.query({
				query,
				variables: { id: numericId },
				fetchPolicy: 'network-only',
			});

			return result.data[config.tableName].map((item: Any) => ({
				value: item[config.valueField],
				label: item[config.labelField],
			}));
			// eslint-disable-next-line unused-imports/no-unused-vars
		} catch (error) {
			//console.error(`Error getting ${config.tableName} by ID:`, error);
			return [];
		}
	};

	const isSearchMode = !config.preload;

	return createFieldConfig({
		datatype: 'constraint',
		label,
		placeholder:
			fieldConfig.placeholder ||
			(isSearchMode
				? `Введите для поиска ${label.toLowerCase()}...`
				: `Выберите ${label.toLowerCase()}`),
		required: fieldConfig.required || false,
		dynamicData: {
			type: 'callback',
			search: isSearchMode,
			callbackConfig: {
				type: 'callback',
				searchCallback,
				getByIdCallback,
				minSearchLength: isSearchMode ? 1 : 0,
				loadingText: 'Загрузка...',
				emptyText: isSearchMode ? 'Введите для поиска' : 'Нет данных',
			},
		},
		...fieldConfig,
	});
}

/**
 * Предустановленные конфигурации для частых таблиц (с правильными названиями из Hasura)
 */
export const HASURA_CONFIGS = {
	partners: {
		tableName: 'partner_partner',
		valueField: 'id',
		labelField: 'title',
		searchFields: ['title'] as string[],
		orderBy: { title: 'asc' as const },
		limit: 100,
		preload: true, // Предзагружаем все подразделения для быстрого доступа
	},
	users: {
		tableName: 'users',
		valueField: 'id',
		labelField: 'display_name',
		searchFields: ['display_name', 'email', 'first_name', 'last_name'] as string[],
		orderBy: { display_name: 'asc' as const },
		limit: 20,
	},
	categories: {
		tableName: 'categories',
		valueField: 'id',
		labelField: 'name',
		searchFields: ['name', 'description'] as string[],
		orderBy: { name: 'asc' as const },
		limit: 20,
	},
	price_types: {
		tableName: 'prdt_price_type',
		valueField: 'id',
		labelField: 'name',
		searchFields: ['name'] as string[],
		orderBy: { name: 'asc' as const },
		limit: 100,
		preload: true, // Предзагружаем все типы цен
	},
	call_providers: {
		tableName: 'cstmr_call_provider',
		valueField: 'id',
		labelField: 'name',
		searchFields: ['name'] as string[],
		orderBy: { name: 'asc' as const },
		limit: 100,
		preload: true, // Предзагружаем всех провайдеров
	},
	customers: {
		tableName: 'cstmr_customer',
		valueField: 'id',
		valueFieldType: 'bigint',
		labelField: 'email',
		searchFields: ['email'] as string[],
		orderBy: { email: 'asc' as const },
		limit: 20,
	},
	currencies: {
		tableName: 'prdt__d_currency',
		valueField: 'code',
		labelField: 'name',
		searchFields: ['name', 'currency_code'] as string[],
		orderBy: { name: 'asc' as const },
		limit: 100,
		preload: true, // Предзагружаем все валюты
	},
	roles: {
		tableName: 'membership_role',
		valueField: 'id',
		labelField: 'title',
		searchFields: ['title'] as string[],
		orderBy: { title: 'asc' as const },
		limit: 100,
		preload: true, // Предзагружаем все роли
		where: { module_id: { _eq: 5 } }, // Фильтруем по module_id = 5
	},
	sections: {
		tableName: 'mngr_department',
		valueField: 'id',
		labelField: 'title',
		searchFields: ['title'] as string[],
		orderBy: { title: 'asc' as const },
		limit: 20,
		preload: true,
	},
};

/**
 * Создает универсальное Hasura constraint-array поле (multiselect) с поиском или предзагрузкой
 */
export function createHasuraConstraintArrayField(
	label: string,
	config: HasuraConstraintConfig,
	fieldConfig: Partial<FormFieldConfig> = {},
): FormFieldConfig {
	// Если включена предзагрузка, загружаем все данные
	const loadDataCallback = async (searchTerm = '') => {
		if (!apolloClient) {
			//console.warn('Apollo client not set for Hasura helper');
			return [];
		}

		let whereCondition = config.where || {};

		// Если есть поисковый термин и это не режим предзагрузки
		if (searchTerm && !config.preload) {
			const searchConditions = config.searchFields.map(field => ({
				[field]: { _ilike: `%${searchTerm}%` },
			}));
			whereCondition = {
				_or: searchConditions,
				...config.where,
			};
		}

		const tableName = config.tableName;
		const query = gql`
			query Load${tableName.replace(/_/g, '')}($where: ${tableName}_bool_exp, $limit: Int!, $orderBy: [${tableName}_order_by!]) {
				${tableName}(where: $where, limit: $limit, order_by: $orderBy) {
					${config.valueField}
					${config.labelField}
				}
			}
		`;

		try {
			const result = await apolloClient.query({
				query,
				variables: {
					where: whereCondition,
					limit: config.limit || (config.preload ? 100 : 20),
					orderBy: config.orderBy || { [config.labelField]: 'asc' },
				},
				fetchPolicy: config.preload ? 'cache-first' : 'network-only',
			});

			return result.data[config.tableName].map((item: Any) => ({
				value: item[config.valueField],
				label: item[config.labelField],
			}));
			// eslint-disable-next-line unused-imports/no-unused-vars
		} catch (error) {
			//console.error(`Error loading ${config.tableName}:`, error);
			return [];
		}
	};

	const searchCallback = async (searchTerm: string) => {
		return loadDataCallback(searchTerm);
	};

	const getByIdCallback = async (ids: string | number | number[]) => {
		if (!apolloClient) {
			//console.warn('Apollo client not set for Hasura helper');
			return [];
		}

		// Преобразуем в массив ID
		const idArray = Array.isArray(ids) ? ids : [ids];
		const numericIds = idArray.map(id => (typeof id === 'string' ? parseInt(id, 10) : id));

		// Определяем тип для GraphQL переменной
		const valueType = config.valueFieldType || 'Int';

		// Создаем GraphQL запрос для получения по ID
		const tableName = config.tableName;
		const query = gql`
			query Get${tableName.replace(/_/g, '')}ByIds($ids: [${valueType}!]!) {
				${tableName}(where: { ${config.valueField}: { _in: $ids } }) {
					${config.valueField}
					${config.labelField}
				}
			}
		`;

		try {
			const result = await apolloClient.query({
				query,
				variables: { ids: numericIds },
				fetchPolicy: 'network-only',
			});

			return result.data[config.tableName].map((item: Any) => ({
				value: item[config.valueField],
				label: item[config.labelField],
			}));
			// eslint-disable-next-line unused-imports/no-unused-vars
		} catch (error) {
			//console.error(`Error getting ${config.tableName} by IDs:`, error);
			return [];
		}
	};

	const isSearchMode = !config.preload;

	return createFieldConfig({
		datatype: 'constraint-array',
		label,
		placeholder:
			fieldConfig.placeholder ||
			(isSearchMode
				? `Введите для поиска ${label.toLowerCase()}...`
				: `Выберите ${label.toLowerCase()}`),
		required: fieldConfig.required || false,
		dynamicData: {
			type: 'callback',
			search: isSearchMode,
			callbackConfig: {
				type: 'callback',
				searchCallback,
				getByIdCallback,
				minSearchLength: isSearchMode ? 1 : 0,
				loadingText: 'Загрузка...',
				emptyText: isSearchMode ? 'Введите для поиска' : 'Нет данных',
			},
		},
		...fieldConfig,
	});
}

/**
 * Создает constraint поле для Department (подразделения) используя бекенд GraphQL API
 * Предзагружает все данные без поиска
 */
export function createDepartmentConstraintField(
	label: string,
	fieldConfig: Partial<FormFieldConfig> = {},
): FormFieldConfig {
	const loadDataCallback = async () => {
		if (!backendApollo) {
			// console.warn('Backend Apollo client not set for Department helper');
			return [];
		}

		try {
			const result = await backendApollo
				.query<DepartmentsResponse>({
					query: GET_DEPARTMENTS_QUERY,
					fetchPolicy: 'cache-first',
				})
				.toPromise();

			const departments = result?.data?.departments || [];
			return departments
				.map(department => ({
					value: department.id,
					label: department.title || '',
				}))
				.sort((a, b) => a.label.localeCompare(b.label, 'ru'));
		} catch {
			// console.error('Error loading departments:', error);
			return [];
		}
	};

	const getByIdCallback = async (id: string | number) => {
		if (!backendApollo) {
			// console.warn('Backend Apollo client not set for Department helper');
			return [];
		}

		const numericId = typeof id === 'string' ? parseInt(id, 10) : id;

		try {
			const result = await backendApollo
				.query<DepartmentByIdResponse>({
					query: GET_DEPARTMENT_BY_ID_QUERY,
					variables: { id: numericId },
					fetchPolicy: 'network-only',
				})
				.toPromise();

			const department = result?.data?.department;
			return department
				? [
						{
							value: department.id,
							label: department.title || '',
						},
					]
				: [];
		} catch {
			// console.error('Error getting department by ID:', error);
			return [];
		}
	};

	return createFieldConfig({
		datatype: 'constraint',
		label,
		placeholder: fieldConfig.placeholder || `Выберите ${label.toLowerCase()}`,
		required: fieldConfig.required || false,
		dynamicData: {
			type: 'callback',
			search: false, // Без поиска, предзагрузка всех данных
			callbackConfig: {
				type: 'callback',
				searchCallback: loadDataCallback,
				getByIdCallback,
				minSearchLength: 0,
				loadingText: 'Загрузка...',
				emptyText: 'Нет данных',
			},
		},
		...fieldConfig,
	});
}

const GET_CONTRACTORS_BY_ACCOUNT = gql`
	query SearchContractorsByAccount($filter: ContractorSearchFilterInput!) {
		searchContractors(filter: $filter) {
			id
			title
		}
	}
`;

interface ContractorsByAccountResponse {
	searchContractors: Array<{ id?: number | null; title?: string | null }>;
}

/**
 * Создаёт constraint поле для контрагентов клиента аккаунта (account.client.contractors).
 * Использует searchContractors с фильтром accountId. Перед загрузкой формы аккаунта
 * необходимо вызвать setCurrentAccountIdForContractors(backend.id) в backendToForm.
 */
export function createAccountContractorsConstraintField(
	label: string,
	fieldConfig: Partial<FormFieldConfig> = {},
): FormFieldConfig {
	const loadDataCallback = async () => {
		if (!backendApollo || currentAccountIdForContractors == null) {
			return [];
		}
		try {
			const result = await backendApollo
				.query<ContractorsByAccountResponse>({
					query: GET_CONTRACTORS_BY_ACCOUNT,
					variables: { filter: { accountId: currentAccountIdForContractors } },
					fetchPolicy: 'network-only',
				})
				.toPromise();
			const contractors = result?.data?.searchContractors ?? [];
			return contractors
				.filter(c => c.id != null)
				.map(c => ({
					value: c.id as number,
					label: c.title ?? String(c.id),
				}))
				.sort((a, b) => a.label.localeCompare(b.label, 'ru'));
		} catch {
			return [];
		}
	};

	const getByIdCallback = async (id: string | number) => {
		if (!backendApollo || currentAccountIdForContractors == null) {
			return [];
		}
		const numericId = typeof id === 'string' ? parseInt(id, 10) : id;
		try {
			const result = await backendApollo
				.query<ContractorsByAccountResponse>({
					query: GET_CONTRACTORS_BY_ACCOUNT,
					variables: { filter: { accountId: currentAccountIdForContractors } },
					fetchPolicy: 'network-only',
				})
				.toPromise();
			const contractors = result?.data?.searchContractors ?? [];
			const found = contractors.find(c => c.id === numericId);
			return found
				? [{ value: found.id as number, label: found.title ?? String(found.id) }]
				: [];
		} catch {
			return [];
		}
	};

	return createFieldConfig({
		datatype: 'constraint',
		label,
		placeholder: fieldConfig.placeholder || `Выберите ${label.toLowerCase()}`,
		required: fieldConfig.required ?? false,
		dynamicData: {
			type: 'callback',
			search: false,
			callbackConfig: {
				type: 'callback',
				searchCallback: loadDataCallback,
				getByIdCallback,
				minSearchLength: 0,
				loadingText: 'Загрузка контрагентов...',
				emptyText: 'Нет контрагентов у клиента',
			},
		},
		...fieldConfig,
	});
}

/**
 * Создает constraint-array поле для Department (подразделения) используя бекенд GraphQL API
 * Предзагружает все данные без поиска
 */
export function createDepartmentConstraintArrayField(
	label: string,
	fieldConfig: Partial<FormFieldConfig> = {},
): FormFieldConfig {
	const loadDataCallback = async () => {
		if (!backendApollo) {
			// console.warn('Backend Apollo client not set for Department helper');
			return [];
		}

		try {
			const result = await backendApollo
				.query<DepartmentsResponse>({
					query: GET_DEPARTMENTS_QUERY,
					fetchPolicy: 'cache-first',
				})
				.toPromise();

			const departments = result?.data?.departments || [];
			return departments
				.map(department => ({
					value: department.id,
					label: department.title || '',
				}))
				.sort((a, b) => a.label.localeCompare(b.label, 'ru'));
		} catch {
			// console.error('Error loading departments:', error);
			return [];
		}
	};

	const getByIdCallback = async (ids: string | number | number[]) => {
		if (!backendApollo) {
			// console.warn('Backend Apollo client not set for Department helper');
			return [];
		}

		const idArray = Array.isArray(ids) ? ids : [ids];
		const numericIds = idArray.map(id => (typeof id === 'string' ? parseInt(id, 10) : id));

		try {
			// Загружаем все departments и фильтруем по ID
			const result = await backendApollo
				.query<DepartmentsResponse>({
					query: GET_DEPARTMENTS_QUERY,
					fetchPolicy: 'network-only',
				})
				.toPromise();

			const departments = result?.data?.departments || [];
			return departments
				.filter(dept => numericIds.includes(dept.id))
				.map(department => ({
					value: department.id,
					label: department.title || '',
				}));
		} catch {
			// console.error('Error getting departments by IDs:', error);
			return [];
		}
	};

	return createFieldConfig({
		datatype: 'constraint-array',
		label,
		placeholder: fieldConfig.placeholder || `Выберите ${label.toLowerCase()}`,
		required: fieldConfig.required || false,
		dynamicData: {
			type: 'callback',
			search: false, // Без поиска, предзагрузка всех данных
			callbackConfig: {
				type: 'callback',
				searchCallback: loadDataCallback,
				getByIdCallback,
				minSearchLength: 0,
				loadingText: 'Загрузка...',
				emptyText: 'Нет данных',
			},
		},
		...fieldConfig,
	});
}

/**
 * Создает constraint поле для User (пользователя) используя бекенд GraphQL API
 * Предзагружает все данные без поиска
 */
export function createUserConstraintField(
	label: string,
	fieldConfig: Partial<FormFieldConfig> = {},
): FormFieldConfig {
	const loadDataCallback = async () => {
		if (!backendApollo) {
			// console.warn('Backend Apollo client not set for User helper');
			return [];
		}

		try {
			const result = await backendApollo
				.query<UsersConstraintResponse>({
					query: GET_USERS_CONSTRAINT_QUERY,
					fetchPolicy: 'cache-first',
				})
				.toPromise();

			const users = result?.data?.users || [];
			return users
				.map(user => {
					// Используем shortName если есть, иначе fullName, иначе email, иначе name
					const label =
						user.shortName ||
						user.fullName ||
						user.email ||
						user.name ||
						`ID: ${user.id}`;
					return {
						value: user.id,
						label,
					};
				})
				.sort((a, b) => a.label.localeCompare(b.label, 'ru'));
		} catch {
			// console.error('Error loading users:', error);
			return [];
		}
	};

	const getByIdCallback = async (id: string | number) => {
		if (!backendApollo) {
			// console.warn('Backend Apollo client not set for User helper');
			return [];
		}

		const numericId = typeof id === 'string' ? parseInt(id, 10) : id;

		try {
			const result = await backendApollo
				.query<UserByIdConstraintResponse>({
					query: GET_USER_BY_ID_CONSTRAINT_QUERY,
					variables: { id: numericId },
					fetchPolicy: 'network-only',
				})
				.toPromise();

			const user = result?.data?.user;
			if (!user) {
				return [];
			}

			const label =
				user.shortName || user.fullName || user.email || user.name || `ID: ${user.id}`;
			return [
				{
					value: user.id,
					label,
				},
			];
		} catch {
			// console.error('Error getting user by ID:', error);
			return [];
		}
	};

	return createFieldConfig({
		datatype: 'constraint',
		label,
		placeholder: fieldConfig.placeholder || `Выберите ${label.toLowerCase()}`,
		required: fieldConfig.required || false,
		dynamicData: {
			type: 'callback',
			search: false, // Без поиска, предзагрузка всех данных
			callbackConfig: {
				type: 'callback',
				searchCallback: loadDataCallback,
				getByIdCallback,
				minSearchLength: 0,
				loadingText: 'Загрузка...',
				emptyText: 'Нет данных',
			},
		},
		...fieldConfig,
	});
}

/**
 * Создает constraint поле для Account (аккаунт/клиент) используя бекенд GraphQL API
 * Поддерживает поиск по email или предзагрузку всех данных
 */
export function createAccountConstraintField(
	label: string,
	fieldConfig: Partial<FormFieldConfig> & { preload?: boolean } = {},
): FormFieldConfig {
	const isPreload = fieldConfig.preload ?? false;

	const loadDataCallback = async (searchTerm = '') => {
		if (!backendApollo) {
			// console.warn('Backend Apollo client not set for Account helper');
			return [];
		}

		try {
			// Если включена предзагрузка, загружаем все данные
			// Если поиск включен, используем фильтр по email
			const filter = isPreload || !searchTerm ? {} : { email: searchTerm };

			const result = await backendApollo
				.query<AccountsConstraintResponse>({
					query: GET_ACCOUNTS_CONSTRAINT_QUERY,
					variables: { filter },
					fetchPolicy: isPreload ? 'cache-first' : 'network-only',
				})
				.toPromise();

			const accounts = result?.data?.accounts || [];
			return accounts
				.map(account => ({
					value: account.id,
					label: account.email || `ID: ${account.id}`,
				}))
				.sort((a, b) => a.label.localeCompare(b.label, 'ru'));
		} catch {
			// console.error('Error loading accounts:', error);
			return [];
		}
	};

	const searchCallback = async (searchTerm: string) => {
		return loadDataCallback(searchTerm);
	};

	const getByIdCallback = async (id: string | number) => {
		if (!backendApollo) {
			// console.warn('Backend Apollo client not set for Account helper');
			return [];
		}

		const numericId = typeof id === 'string' ? parseInt(id, 10) : id;

		try {
			const result = await backendApollo
				.query<AccountByIdConstraintResponse>({
					query: GET_ACCOUNT_BY_ID_CONSTRAINT_QUERY,
					variables: { id: numericId },
					fetchPolicy: 'network-only',
				})
				.toPromise();

			const account = result?.data?.account;
			if (!account) {
				return [];
			}

			return [
				{
					value: account.id,
					label: account.email || `ID: ${account.id}`,
				},
			];
		} catch {
			// console.error('Error getting account by ID:', error);
			return [];
		}
	};

	const { preload: _preload, ...restFieldConfig } = fieldConfig;

	return createFieldConfig({
		datatype: 'constraint',
		label,
		placeholder:
			restFieldConfig.placeholder ||
			(isPreload
				? `Выберите ${label.toLowerCase()}`
				: `Введите email для поиска ${label.toLowerCase()}...`),
		required: restFieldConfig.required || false,
		dynamicData: {
			type: 'callback',
			search: !isPreload, // Поиск включен, если не включена предзагрузка
			callbackConfig: {
				type: 'callback',
				searchCallback,
				getByIdCallback,
				minSearchLength: isPreload ? 0 : 1, // Минимум 1 символ для поиска
				loadingText: 'Загрузка...',
				emptyText: isPreload ? 'Нет данных' : 'Введите email для поиска',
			},
		},
		...restFieldConfig,
	});
}

/**
 * Экспортируем конфигурации для использования с createHasuraConstraintField
 */
export const PARTNERS_CONFIG = HASURA_CONFIGS.partners;
export const USERS_CONFIG = HASURA_CONFIGS.users;
export const CATEGORIES_CONFIG = HASURA_CONFIGS.categories;
export const PRICE_TYPES_CONFIG = HASURA_CONFIGS.price_types;
export const CALL_PROVIDERS_CONFIG = HASURA_CONFIGS.call_providers;
export const CUSTOMERS_CONFIG = HASURA_CONFIGS.customers;
export const CURRENCY_CONFIG = HASURA_CONFIGS.currencies;
export const ROLES_CONFIG = HASURA_CONFIGS.roles;
export const SECTIONS_CONFIG = HASURA_CONFIGS.sections;

/**
 * Создает constraint-array поле для Role (роли) используя бекенд GraphQL API
 * Предзагружает все данные без поиска
 */
export function createRoleConstraintArrayField(
	label: string,
	fieldConfig: Partial<FormFieldConfig> = {},
	moduleId?: number,
): FormFieldConfig {
	const loadDataCallback = async () => {
		if (!backendApollo) {
			// console.warn('Backend Apollo client not set for Role helper');
			return [];
		}

		try {
			const result = await backendApollo
				.query<RolesResponse>({
					query: GET_ROLES_QUERY,
					variables: moduleId !== undefined ? { moduleId } : {},
					fetchPolicy: 'cache-first',
				})
				.toPromise();

			const roles = result?.data?.roles || [];
			return roles
				.map(role => ({
					value: role.id,
					label: role.title || role.name || '',
				}))
				.sort((a, b) => a.label.localeCompare(b.label, 'ru'));
		} catch {
			// console.error('Error loading roles:', error);
			return [];
		}
	};

	const getByIdCallback = async (ids: string | number | number[]) => {
		if (!backendApollo) {
			// console.warn('Backend Apollo client not set for Role helper');
			return [];
		}

		const idArray = Array.isArray(ids) ? ids : [ids];
		const numericIds = idArray.map(id => (typeof id === 'string' ? parseInt(id, 10) : id));

		try {
			// Загружаем все roles и фильтруем по ID
			const result = await backendApollo
				.query<RolesResponse>({
					query: GET_ROLES_QUERY,
					variables: moduleId !== undefined ? { moduleId } : {},
					fetchPolicy: 'network-only',
				})
				.toPromise();

			const roles = result?.data?.roles || [];
			return roles
				.filter(role => numericIds.includes(role.id))
				.map(role => ({
					value: role.id,
					label: role.title || role.name || '',
				}));
		} catch {
			// console.error('Error getting roles by IDs:', error);
			return [];
		}
	};

	return createFieldConfig({
		datatype: 'constraint-array',
		label,
		placeholder: fieldConfig.placeholder || `Выберите ${label.toLowerCase()}`,
		required: fieldConfig.required || false,
		dynamicData: {
			type: 'callback',
			search: false, // Без поиска, предзагрузка всех данных
			callbackConfig: {
				type: 'callback',
				searchCallback: loadDataCallback,
				getByIdCallback,
				minSearchLength: 0,
				loadingText: 'Загрузка...',
				emptyText: 'Нет данных',
			},
		},
		...fieldConfig,
	});
}

/**
 * Создает constraint-array поле для TypeService (типы сервисов) используя бекенд GraphQL API
 * Предзагружает все данные без поиска
 */
export function createTypeServiceConstraintArrayField(
	label: string,
	fieldConfig: Partial<FormFieldConfig> = {},
): FormFieldConfig {
	const loadDataCallback = async () => {
		if (!backendApollo) {
			// console.warn('Backend Apollo client not set for TypeService helper');
			return [];
		}

		try {
			const result = await backendApollo
				.query<TypeServicesResponse>({
					query: GET_TYPE_SERVICES_QUERY,
					fetchPolicy: 'cache-first',
				})
				.toPromise();

			const typeServices = result?.data?.typeServices || [];
			return typeServices
				.map(typeService => ({
					value: typeService.id,
					label: typeService.name || '',
				}))
				.sort((a, b) => a.label.localeCompare(b.label, 'ru'));
		} catch {
			// console.error('Error loading type services:', error);
			return [];
		}
	};

	const getByIdCallback = async (ids: string | number | number[]) => {
		if (!backendApollo) {
			// console.warn('Backend Apollo client not set for TypeService helper');
			return [];
		}

		const idArray = Array.isArray(ids) ? ids : [ids];
		const numericIds = idArray.map(id => (typeof id === 'string' ? parseInt(id, 10) : id));

		try {
			// Загружаем все typeServices и фильтруем по ID
			const result = await backendApollo
				.query<TypeServicesResponse>({
					query: GET_TYPE_SERVICES_QUERY,
					fetchPolicy: 'network-only',
				})
				.toPromise();

			const typeServices = result?.data?.typeServices || [];
			return typeServices
				.filter(typeService => numericIds.includes(typeService.id))
				.map(typeService => ({
					value: typeService.id,
					label: typeService.name || '',
				}));
		} catch {
			// console.error('Error getting type services by IDs:', error);
			return [];
		}
	};

	return createFieldConfig({
		datatype: 'constraint-array',
		label,
		placeholder: fieldConfig.placeholder || `Выберите ${label.toLowerCase()}`,
		required: fieldConfig.required || false,
		dynamicData: {
			type: 'callback',
			search: false, // Без поиска, предзагрузка всех данных
			callbackConfig: {
				type: 'callback',
				searchCallback: loadDataCallback,
				getByIdCallback,
				minSearchLength: 0,
				loadingText: 'Загрузка...',
				emptyText: 'Нет данных',
			},
		},
		...fieldConfig,
	});
}

/**
 * Создает constraint поле для Section (секция) используя бекенд GraphQL API
 * Предзагружает все данные без поиска
 */
export function createSectionConstraintField(
	label: string,
	fieldConfig: Partial<FormFieldConfig> = {},
): FormFieldConfig {
	const loadDataCallback = async () => {
		if (!backendApollo) {
			// console.warn('Backend Apollo client not set for Section helper');
			return [];
		}

		try {
			const result = await backendApollo
				.query<SectionsResponse>({
					query: GET_SECTIONS_QUERY,
					fetchPolicy: 'cache-first',
				})
				.toPromise();

			const sections = result?.data?.sections || [];
			return sections
				.map(section => ({
					value: section.id,
					label: section.title || '',
				}))
				.sort((a, b) => a.label.localeCompare(b.label, 'ru'));
		} catch {
			// console.error('Error loading sections:', error);
			return [];
		}
	};

	const getByIdCallback = async (id: string | number) => {
		if (!backendApollo) {
			// console.warn('Backend Apollo client not set for Section helper');
			return [];
		}

		const numericId = typeof id === 'string' ? parseInt(id, 10) : id;

		try {
			const result = await backendApollo
				.query<SectionByIdResponse>({
					query: GET_SECTION_BY_ID_QUERY,
					variables: { id: numericId },
					fetchPolicy: 'network-only',
				})
				.toPromise();

			const section = result?.data?.section;
			return section
				? [
						{
							value: section.id,
							label: section.title || '',
						},
					]
				: [];
		} catch {
			// console.error('Error getting section by ID:', error);
			return [];
		}
	};

	return createFieldConfig({
		datatype: 'constraint',
		label,
		placeholder: fieldConfig.placeholder || `Выберите ${label.toLowerCase()}`,
		required: fieldConfig.required || false,
		dynamicData: {
			type: 'callback',
			search: false, // Без поиска, предзагрузка всех данных
			callbackConfig: {
				type: 'callback',
				searchCallback: loadDataCallback,
				getByIdCallback,
				minSearchLength: 0,
				loadingText: 'Загрузка...',
				emptyText: 'Нет данных',
			},
		},
		...fieldConfig,
	});
}
