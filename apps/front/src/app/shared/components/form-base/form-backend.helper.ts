import { gql } from '@apollo/client';
import { Apollo } from 'apollo-angular';
import { FormFieldConfig } from './form-builder.interface';
import { createFieldConfig } from './form-config.helper';
import {
	GET_ACCOUNTS_CONSTRAINT_QUERY,
	GET_ACCOUNT_BY_ID_CONSTRAINT_QUERY,
	AccountByIdConstraintResponse,
	AccountsConstraintResponse,
} from '../../graphql/accounts/accounts-constraint.query';
import {
	GET_CALL_PROVIDER_BY_ID_QUERY,
	GET_CALL_PROVIDERS_QUERY,
	CallProviderByIdResponse,
	CallProvidersResponse,
} from '../../graphql/call-providers/call-providers.query';
import {
	GET_DEPARTMENTS_QUERY,
	GET_DEPARTMENT_BY_ID_QUERY,
	DepartmentByIdResponse,
	DepartmentsResponse,
} from '../../graphql/departments/departments.query';
import { GET_ROLES_QUERY, RolesResponse } from '../../graphql/roles/roles.query';
import {
	GET_SECTIONS_QUERY,
	GET_SECTION_BY_ID_QUERY,
	SectionByIdResponse,
	SectionsResponse,
} from '../../graphql/sections/sections.query';

let backendApollo: Apollo | null = null;

export function setBackendApolloClient(client: Apollo): void {
	backendApollo = client;
}

export function createDepartmentConstraintField(
	label: string,
	fieldConfig: Partial<FormFieldConfig> = {},
): FormFieldConfig {
	const loadDataCallback = async () => {
		if (!backendApollo) return [];
		try {
			const result = await backendApollo
				.query<DepartmentsResponse>({ query: GET_DEPARTMENTS_QUERY, fetchPolicy: 'cache-first' })
				.toPromise();
			return (result?.data?.departments || [])
				.map(department => ({ value: department.id, label: department.title || '' }))
				.sort((a, b) => a.label.localeCompare(b.label, 'ru'));
		} catch {
			return [];
		}
	};

	const getByIdCallback = async (id: string | number) => {
		if (!backendApollo) return [];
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
			return department ? [{ value: department.id, label: department.title || '' }] : [];
		} catch {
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
			search: false,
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

export function createCallProviderConstraintField(
	label: string,
	fieldConfig: Partial<FormFieldConfig> = {},
): FormFieldConfig {
	const loadDataCallback = async () => {
		if (!backendApollo) return [];
		try {
			const result = await backendApollo
				.query<CallProvidersResponse>({
					query: GET_CALL_PROVIDERS_QUERY,
					fetchPolicy: 'cache-first',
				})
				.toPromise();
			return (result?.data?.callProviders || [])
				.map(p => ({ value: p.id, label: p.name || '' }))
				.sort((a, b) => a.label.localeCompare(b.label, 'ru'));
		} catch {
			return [];
		}
	};

	const getByIdCallback = async (id: string | number) => {
		if (!backendApollo) return [];
		const numericId = typeof id === 'string' ? parseInt(id, 10) : id;
		try {
			const result = await backendApollo
				.query<CallProviderByIdResponse>({
					query: GET_CALL_PROVIDER_BY_ID_QUERY,
					variables: { id: numericId },
					fetchPolicy: 'network-only',
				})
				.toPromise();
			const provider = result?.data?.callProvider;
			return provider ? [{ value: provider.id, label: provider.name || '' }] : [];
		} catch {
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
			search: false,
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

export function createDepartmentConstraintArrayField(
	label: string,
	fieldConfig: Partial<FormFieldConfig> = {},
): FormFieldConfig {
	const loadDataCallback = async () => {
		if (!backendApollo) return [];
		try {
			const result = await backendApollo
				.query<DepartmentsResponse>({ query: GET_DEPARTMENTS_QUERY, fetchPolicy: 'cache-first' })
				.toPromise();
			return (result?.data?.departments || [])
				.map(department => ({ value: department.id, label: department.title || '' }))
				.sort((a, b) => a.label.localeCompare(b.label, 'ru'));
		} catch {
			return [];
		}
	};

	const getByIdCallback = async (ids: string | number | number[]) => {
		if (!backendApollo) return [];
		const idArray = Array.isArray(ids) ? ids : [ids];
		const numericIds = idArray.map(id => (typeof id === 'string' ? parseInt(id, 10) : id));
		try {
			const result = await backendApollo
				.query<DepartmentsResponse>({ query: GET_DEPARTMENTS_QUERY, fetchPolicy: 'network-only' })
				.toPromise();
			return (result?.data?.departments || [])
				.filter(dept => numericIds.includes(dept.id))
				.map(department => ({ value: department.id, label: department.title || '' }));
		} catch {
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
			search: false,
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

export function createAccountConstraintField(
	label: string,
	fieldConfig: Partial<FormFieldConfig> & { preload?: boolean } = {},
): FormFieldConfig {
	const isPreload = fieldConfig.preload ?? false;

	const loadDataCallback = async (searchTerm = '') => {
		if (!backendApollo) return [];
		try {
			const filter = isPreload || !searchTerm ? {} : { email: searchTerm };
			const result = await backendApollo
				.query<AccountsConstraintResponse>({
					query: GET_ACCOUNTS_CONSTRAINT_QUERY,
					variables: { filter },
					fetchPolicy: isPreload ? 'cache-first' : 'network-only',
				})
				.toPromise();
			return (result?.data?.accounts || [])
				.map(account => ({ value: account.id, label: account.email || `ID: ${account.id}` }))
				.sort((a, b) => a.label.localeCompare(b.label, 'ru'));
		} catch {
			return [];
		}
	};

	const getByIdCallback = async (id: string | number) => {
		if (!backendApollo) return [];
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
			return account ? [{ value: account.id, label: account.email || `ID: ${account.id}` }] : [];
		} catch {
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
			search: !isPreload,
			callbackConfig: {
				type: 'callback',
				searchCallback: async (searchTerm: string) => loadDataCallback(searchTerm),
				getByIdCallback,
				minSearchLength: isPreload ? 0 : 1,
				loadingText: 'Загрузка...',
				emptyText: isPreload ? 'Нет данных' : 'Введите email для поиска',
			},
		},
		...restFieldConfig,
	});
}

export function createRoleConstraintArrayField(
	label: string,
	fieldConfig: Partial<FormFieldConfig> = {},
	moduleId?: number,
): FormFieldConfig {
	const loadDataCallback = async () => {
		if (!backendApollo) return [];
		try {
			const result = await backendApollo
				.query<RolesResponse>({
					query: GET_ROLES_QUERY,
					variables: moduleId !== undefined ? { moduleId } : {},
					fetchPolicy: 'cache-first',
				})
				.toPromise();
			return (result?.data?.roles || [])
				.map(role => ({ value: role.id, label: role.title || role.name || '' }))
				.sort((a, b) => a.label.localeCompare(b.label, 'ru'));
		} catch {
			return [];
		}
	};

	const getByIdCallback = async (ids: string | number | number[]) => {
		if (!backendApollo) return [];
		const idArray = Array.isArray(ids) ? ids : [ids];
		const numericIds = idArray.map(id => (typeof id === 'string' ? parseInt(id, 10) : id));
		try {
			const result = await backendApollo
				.query<RolesResponse>({
					query: GET_ROLES_QUERY,
					variables: moduleId !== undefined ? { moduleId } : {},
					fetchPolicy: 'network-only',
				})
				.toPromise();
			return (result?.data?.roles || [])
				.filter(role => numericIds.includes(role.id))
				.map(role => ({ value: role.id, label: role.title || role.name || '' }));
		} catch {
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
			search: false,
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

export function createSectionConstraintField(
	label: string,
	fieldConfig: Partial<FormFieldConfig> = {},
): FormFieldConfig {
	const loadDataCallback = async () => {
		if (!backendApollo) return [];
		try {
			const result = await backendApollo
				.query<SectionsResponse>({ query: GET_SECTIONS_QUERY, fetchPolicy: 'cache-first' })
				.toPromise();
			return (result?.data?.sections || [])
				.map(section => ({ value: section.id, label: section.title || '' }))
				.sort((a, b) => a.label.localeCompare(b.label, 'ru'));
		} catch {
			return [];
		}
	};

	const getByIdCallback = async (id: string | number) => {
		if (!backendApollo) return [];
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
			return section ? [{ value: section.id, label: section.title || '' }] : [];
		} catch {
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
			search: false,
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
