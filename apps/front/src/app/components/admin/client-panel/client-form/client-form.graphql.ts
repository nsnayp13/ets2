import { gql } from '@apollo/client';

export const GET_ACCOUNT = gql`
	query GetAccount($id: Int!) {
		account(id: $id) {
			apiEnabled
			branchId
			complexEnabled
			contractorDefaultId
			dateCreate
			email
			hideCheap
			hideCheapValue
			id
			maxHitCount
			minOrderSum
			phone
		}
	}
`;

export const UPDATE_ACCOUNT = gql`
	mutation UpdateAccount($input: AccountUpdateInput!) {
		updateAccount(input: $input) {
			active
			apiEnabled
			email
			phone
		}
	}
`;

export const CREATE_ACCOUNT = gql`
	mutation CreateAccount($input: AccountCreateInput!) {
		createAccount(id: $id) {
			apiEnabled
			branchId
			complexEnabled
			contractorDefaultId
			dateCreate
			email
			hideCheap
			hideCheapValue
			id
			maxHitCount
			minOrderSum
			phone
		}
	}
`;

export interface AccountResponse {
	id?: number | null;
	email?: string | null;
	phone?: string | null;
	name?: string | null;
	lastName?: string | null;
	apiEnabled?: boolean | null;
	complexEnabled?: boolean | null;
	minOrderSum?: number | null;
}

// GraphQL мутация для удаления пользователя
export const DELETE_ACCOUNT = gql`
	mutation DeleteAccount($id: Int!) {
		deleteAccount(id: $id)
	}
`;

export interface GetAccountResponse {
	account: AccountResponse;
}

export interface CreateAccountResponse {
	createAccount: AccountResponse;
}

export interface UpdateAccountResponse {
	updateAccount: AccountResponse;
}

export interface DeleteAccountResponse {
	deleteAccount: boolean;
}
