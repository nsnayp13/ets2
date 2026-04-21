import { gql } from '@apollo/client';
import { AccountOutput } from '@common/back-gql/graphql';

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
			client {
				id
			}
			contractorDefaultId
			dateCreate
			name
			secondName
			lastName
		}
	}
`;

export const CREATE_ACCOUNT = gql`
	mutation CreateAccount($input: AccountCreateInput!) {
		createAccount(input: $input) {
			id
			email
			phone
			name
			secondName
			lastName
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
		}
	}
`;

export const UPDATE_ACCOUNT = gql`
	mutation UpdateAccount($input: AccountPatchInput!) {
		patchAccount(input: $input) {
			id
			email
			phone
			name
			secondName
			lastName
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
		}
	}
`;

// GraphQL мутация для удаления аккаунта
export const DELETE_ACCOUNT = gql`
	mutation DeleteAccount($id: Int!) {
		deleteAccount(id: $id)
	}
`;

export interface GetAccountResponse {
	account: AccountOutput;
}

export interface CreateAccountResponse {
	createAccount: AccountOutput;
}

export interface UpdateAccountResponse {
	patchAccount: AccountOutput;
}

export interface DeleteAccountResponse {
	deleteAccount: boolean;
}

/** Контрагенты аккаунта для выбора контрагента по умолчанию */
export const SEARCH_CONTRACTORS_BY_ACCOUNT = gql`
	query SearchContractorsByAccount($filter: ContractorSearchFilterInput!) {
		searchContractors(filter: $filter) {
			id
			title
		}
	}
`;

export interface SearchContractorsByAccountResponse {
	searchContractors: Array<{ id?: number | null; title?: string | null }>;
}

export const GET_MIN_ORDER_SUM_OPTIONS = gql`
	query GetMinOrderSumOptions {
		minOrderSumOptions {
			id
			label
		}
	}
`;

export interface GetMinOrderSumOptionsResponse {
	minOrderSumOptions: Array<{ id: number; label: string }>;
}
