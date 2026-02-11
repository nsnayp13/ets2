import { gql } from 'apollo-angular';
import { UserOutput, UserFilterInput } from '@common/back-gql/graphql';

/**
 * GraphQL запросы для lookup пользователей
 */

/** Запрос одного пользователя по ID */
export const GET_USER_LOOKUP = gql`
	query GetUserLookup($id: Int!) {
		user(id: $id) {
			id
			name
			secondName
			lastName
			fullName
			shortName
			email
			department {
				id
				title
			}
			section {
				id
				title
			}
			active
			photoFile {
				filepath
			}
		}
	}
`;

/** Запрос списка пользователей с фильтром */
export const GET_USERS_LOOKUP = gql`
	query GetUsersLookup($filter: UserFilterInput) {
		users(filter: $filter) {
			id
			name
			secondName
			lastName
			fullName
			shortName
			email
			department {
				id
				title
			}
			section {
				id
				title
			}
			active
			photoFile {
				filepath
			}
		}
	}
`;

/** Типы для ответов */
export interface GetUserLookupResponse {
	user: UserOutput | null;
}

export interface GetUsersLookupResponse {
	users: UserOutput[];
}

export interface GetUserLookupVariables {
	id: number;
}

export interface GetUsersLookupVariables {
	filter?: UserFilterInput;
}
