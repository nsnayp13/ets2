import { gql } from 'apollo-angular';

export const CREATE_TASKS_FOR_CLIENTS = gql`
	mutation CreateTasksForClients($input: TaskCreateForClientsInput!) {
		createTasksForClients(input: $input) {
			id
			title
			entityId
			entityTypeId
		}
	}
`;

export const GET_COMPANIES_BY_IDS = gql`
	query GetCompaniesByIds($filter: CompanyFilterInput) {
		companies(filter: $filter) {
			id
			name
		}
	}
`;

export const GET_ACCOUNTS_BY_IDS = gql`
	query GetAccountsByIds($filter: AccountFilterInput) {
		accounts(filter: $filter) {
			id
			email
		}
	}
`;

export const GET_CLIENTS_BY_IDS = gql`
	query GetClientsByIds($filter: ClientFilterInput) {
		clients(filter: $filter) {
			id
			company {
				name
			}
		}
	}
`;

export interface CompanyItem {
	id: number;
	name?: string | null;
}

export interface AccountItem {
	id: number;
	email?: string | null;
}

export interface ClientItem {
	id: number;
	company?: { name?: string | null } | null;
}

export interface GetCompaniesByIdsResponse {
	companies: CompanyItem[];
}

export interface GetAccountsByIdsResponse {
	accounts: AccountItem[];
}

export interface GetClientsByIdsResponse {
	clients: ClientItem[];
}
