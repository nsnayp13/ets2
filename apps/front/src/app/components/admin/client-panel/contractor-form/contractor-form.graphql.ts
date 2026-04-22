import { gql } from '@apollo/client';
import { ContractorOutput } from '@common/back-gql/graphql';

export const GET_CONTRACTOR = gql`
	query GetContractor($id: Int!) {
		contractor(id: $id) {
			id
			title
			inn
			kpp
			code1c
			uid1c
			firstName
			secondName
			lastName
			fullName
			address
			typeId
			type {
				id
			}
		}
	}
`;

export const CREATE_CONTRACTOR = gql`
	mutation CreateContractor($input: ContractorCreateInput!) {
		createContractor(input: $input) {
			id
			title
			inn
			kpp
			code1c
			uid1c
			firstName
			secondName
			lastName
			fullName
			address
			typeId
			type {
				id
			}
		}
	}
`;

export const UPDATE_CONTRACTOR = gql`
	mutation UpdateContractor($input: ContractorUpdateInput!) {
		updateContractor(input: $input) {
			id
			title
			inn
			kpp
			code1c
			uid1c
			firstName
			secondName
			lastName
			fullName
			address
			typeId
			type {
				id
			}
		}
	}
`;

export interface GetContractorResponse {
	contractor: ContractorOutput | null;
}

export const SEARCH_CONTRACTORS = gql`
	query SearchContractors($filter: ContractorSearchFilterInput!) {
		searchContractors(filter: $filter) {
			id
			title
			inn
			kpp
			code1c
			uid1c
			firstName
			secondName
			lastName
			fullName
			address
			typeId
			type {
				id
			}
			linkedClients {
				id
				companyName
			}
		}
	}
`;

export interface CreateContractorResponse {
	createContractor: ContractorOutput;
}

export interface UpdateContractorResponse {
	updateContractor: ContractorOutput;
}

export interface SearchContractorsResponse {
	searchContractors: ContractorOutput[];
}
