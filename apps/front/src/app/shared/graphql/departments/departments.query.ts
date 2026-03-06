import { gql } from 'apollo-angular';
import { DepartmentOutput } from '@common/back-gql/graphql';

// GraphQL запрос для получения всех подразделений (требует авторизации)
export const GET_DEPARTMENTS_QUERY = gql`
	query Departments {
		departments {
			id
			title
		}
	}
`;

// Публичный запрос подразделений (без авторизации, для регистрации)
export const GET_DEPARTMENTS_PUBLIC_QUERY = gql`
	query DepartmentsPublic {
		departmentsPublic {
			id
			title
		}
	}
`;

// Публичный запрос подразделений с контактами для географии присутствия
export const GET_DEPARTMENTS_GEO_QUERY = gql`
	query DepartmentsGeo {
		departmentsPublic {
			id
			title
			address
			telephone
			email
			workTime
			shortName
			linkYaMap
			linkYaNavi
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

export type DepartmentsPublicResponse = {
	departmentsPublic: DepartmentOutput[];
};

export type DepartmentsGeoResponse = {
	departmentsPublic: Array<
		Pick<
			DepartmentOutput,
			'id' | 'title' | 'address' | 'telephone' | 'email' | 'workTime' | 'shortName' | 'linkYaMap' | 'linkYaNavi'
		>
	>;
};

export type DepartmentByIdResponse = {
	department: DepartmentOutput;
};
