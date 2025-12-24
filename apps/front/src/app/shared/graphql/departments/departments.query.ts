import { gql } from 'apollo-angular';

// GraphQL запрос для получения всех подразделений
export const GET_DEPARTMENTS_QUERY = gql`
	query Departments {
		departments {
			id
			title
		}
	}
`;

// GraphQL запрос для получения подразделения по ID
export const GET_DEPARTMENT_BY_ID_QUERY = gql`
	query GetDepartmentById($id: Int!) {
		department(id: $id) {
			id
			title
		}
	}
`;

// Типы для GraphQL ответа
export interface DepartmentResponse {
	id: number;
	title?: string | null;
}

export interface DepartmentsResponse {
	departments: DepartmentResponse[];
}

export interface DepartmentByIdResponse {
	department: DepartmentResponse;
}
