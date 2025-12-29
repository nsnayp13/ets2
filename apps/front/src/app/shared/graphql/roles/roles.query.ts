import { gql } from 'apollo-angular';
import { RoleOutput } from '@common/back-gql/graphql';

// GraphQL запрос для получения всех ролей
export const GET_ROLES_QUERY = gql`
	query Roles($moduleId: Int) {
		roles(moduleId: $moduleId) {
			id
			name
			title
			description
			priority
			moduleId
		}
	}
`;

// GraphQL запрос для получения роли по ID
export const GET_ROLE_BY_ID_QUERY = gql`
	query GetRoleById($id: Int!) {
		role(id: $id) {
			id
			name
			title
			description
			priority
			moduleId
		}
	}
`;

// Типы для GraphQL ответа из @common
export type RolesResponse = {
	roles: RoleOutput[];
};

export type RoleByIdResponse = {
	role: RoleOutput | null;
};
