import { gql } from 'apollo-angular';

// GraphQL запрос для получения всех аккаунтов (для constraint полей)
export const GET_ACCOUNTS_CONSTRAINT_QUERY = gql`
	query AccountsConstraint($filter: AccountFilterInput) {
		accounts(filter: $filter) {
			id
			email
		}
	}
`;

// GraphQL запрос для получения аккаунта по ID
export const GET_ACCOUNT_BY_ID_CONSTRAINT_QUERY = gql`
	query GetAccountByIdConstraint($id: Int!) {
		account(id: $id) {
			id
			email
		}
	}
`;

// Типы для GraphQL ответа
export interface AccountConstraintResponse {
	id: number;
	email?: string | null;
}

export interface AccountsConstraintResponse {
	accounts: AccountConstraintResponse[];
}

export interface AccountByIdConstraintResponse {
	account: AccountConstraintResponse | null;
}
