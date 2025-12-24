import {
	GET_DEPARTMENTS_QUERY,
	GET_DEPARTMENT_BY_ID_QUERY,
	DepartmentsResponse,
	DepartmentByIdResponse,
} from '../../../shared/graphql/departments/departments.query';

// Реэкспорт запросов из общего модуля
export const GET_PARTNERS_QUERY = GET_DEPARTMENTS_QUERY;
export const GET_PARTNER_BY_ID_QUERY = GET_DEPARTMENT_BY_ID_QUERY;

// Конфигурация для GraphQL запроса партнеров (предзагрузка всех данных)
export const PARTNERS_GQL_CONFIG = {
	query: GET_DEPARTMENTS_QUERY,
	dataKey: 'departments',
	dataMapper: (data: DepartmentsResponse) => {
		const departments = data.departments || [];
		return departments
			.map(department => ({
				value: department.id.toString(),
				label: department.title || '',
			}))
			.sort((a, b) => a.label.localeCompare(b.label, 'ru')); // Сортируем по алфавиту
	},
};

// Конфигурация для получения партнера по ID
export const PARTNER_BY_ID_GQL_CONFIG = {
	query: GET_DEPARTMENT_BY_ID_QUERY,
	dataKey: 'department',
	dataMapper: (data: DepartmentByIdResponse) => {
		const department = data.department;
		return department
			? [
					{
						value: department.id.toString(),
						label: department.title || '',
					},
				]
			: [];
	},
};
