import { ApolloClient, gql } from '@apollo/client';
import { FormFieldConfig } from './form-builder.interface';
import { createFieldConfig } from './form-config.helper';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

// Глобальный Apollo Client
let apolloClient: ApolloClient | null = null;

/**
 * Устанавливает Apollo Client для использования в Hasura хелперах
 */
export function setHasuraApolloClient(client: ApolloClient): void {
	apolloClient = client;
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
