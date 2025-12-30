import { gql } from 'apollo-angular';
import { DepartmentOutput } from '@common/back-gql/graphql';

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

// Типы для GraphQL ответа из @common
export type DepartmentsResponse = {
	departments: DepartmentOutput[];
};

export type DepartmentByIdResponse = {
	department: DepartmentOutput;
};
