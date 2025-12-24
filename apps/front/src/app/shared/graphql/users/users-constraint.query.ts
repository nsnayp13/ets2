import { gql } from 'apollo-angular';

// GraphQL запрос для получения всех пользователей (для constraint полей)
export const GET_USERS_CONSTRAINT_QUERY = gql`
	query UsersConstraint {
		users {
			id
			shortName
			fullName
			email
			name
			lastName
		}
	}
`;

// GraphQL запрос для получения пользователя по ID
export const GET_USER_BY_ID_CONSTRAINT_QUERY = gql`
	query GetUserByIdConstraint($id: Int!) {
		user(id: $id) {
			id
			shortName
			fullName
			email
			name
			lastName
		}
	}
`;

// Типы для GraphQL ответа
export interface UserConstraintResponse {
	id: number;
	shortName?: string | null;
	fullName?: string | null;
	email?: string | null;
	name?: string | null;
	lastName?: string | null;
}

export interface UsersConstraintResponse {
	users: UserConstraintResponse[];
}

export interface UserByIdConstraintResponse {
	user: UserConstraintResponse;
}
