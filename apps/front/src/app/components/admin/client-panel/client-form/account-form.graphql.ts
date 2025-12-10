import { gql } from '@apollo/client';

export const GET_ACCOUNT = gql`
	query GetAccount($id: Int!) {
		account(id: $id) {
			id
			email
			phone
			active
			apiEnabled
			complexEnabled
			hideCheap
			hideCheapValue
			maxHitCount
			minOrderSum
			branchId
			contractorDefaultId
			dateCreate
			name
			secondName
			lastName
		}
	}
`;

export const UPDATE_ACCOUNT = gql`
	mutation UpdateAccount($input: AccountUpdateInput!) {
		updateAccount(input: $input) {
			id
			email
			phone
			name
			secondName
			lastName
			active
			apiEnabled
		}
	}
`;

// Примечание: Мутация createAccount отсутствует в GraphQL схеме
// Создание аккаунтов происходит через другой механизм (например, signup)
// export const CREATE_ACCOUNT = gql`...`;

export interface AccountResponse {
	id?: number | null;
	email?: string | null;
	phone?: string | null;
	name?: string | null;
	secondName?: string | null;
	lastName?: string | null;
	active?: boolean | null;
	apiEnabled?: boolean | null;
	complexEnabled?: boolean | null;
	hideCheap?: boolean | null;
	hideCheapValue?: number | null;
	maxHitCount?: number | null;
	minOrderSum?: number | null;
	branchId?: number | null;
	contractorDefaultId?: number | null;
	dateCreate?: Date | null;
}

// GraphQL мутация для удаления аккаунта
export const DELETE_ACCOUNT = gql`
	mutation DeleteAccount($id: Int!) {
		deleteAccount(id: $id)
	}
`;

export interface GetAccountResponse {
	account: AccountResponse;
}

// export interface CreateAccountResponse {
// 	createAccount: AccountResponse;
// }

export interface UpdateAccountResponse {
	updateAccount: AccountResponse;
}

export interface DeleteAccountResponse {
	deleteAccount: boolean;
}
