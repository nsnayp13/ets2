import { gql } from '@apollo/client';

/** Запрос потенциала клиента и списка запросов на изменение */
export const GET_CLIENT_POTENTIAL_AND_QUERIES = gql`
	query GetClientPotentialAndQueries($id: Int!, $filter: ClientPotentialQueryFilterInput!) {
		client(id: $id) {
			id
			potential
			responsibleId
		}
		clientPotentialQueries(filter: $filter) {
			id
			companyDepartmentId
			value
			userId
			dateCreate
			accepted
			acceptedUserId
			acceptedDate
			user {
				id
				name
				secondName
				lastName
			}
		}
	}
`;

export const PATCH_CLIENT_POTENTIAL = gql`
	mutation PatchClientPotential($input: ClientPatchInput!) {
		patchClient(input: $input) {
			id
			potential
		}
	}
`;

export const CREATE_CLIENT_POTENTIAL_QUERY = gql`
	mutation CreateClientPotentialQuery($input: ClientPotentialQueryCreateInput!) {
		createClientPotentialQuery(input: $input) {
			id
			companyDepartmentId
			value
			userId
			dateCreate
		}
	}
`;

export const UPDATE_CLIENT_POTENTIAL_QUERY = gql`
	mutation UpdateClientPotentialQuery($input: ClientPotentialQueryUpdateInput!) {
		updateClientPotentialQuery(input: $input) {
			id
			accepted
			acceptedUserId
			acceptedDate
		}
	}
`;

export const DELETE_CLIENT_POTENTIAL_QUERY = gql`
	mutation DeleteClientPotentialQuery($id: Float!) {
		deleteClientPotentialQuery(id: $id)
	}
`;
