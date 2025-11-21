import { gql } from 'apollo-angular';

export const GET_PRODUCT_SEARCH = gql`
	query Query($query: String!, $type: Float) {
		productSearch(query: $query, type: $type) {
			brand
			department
			hitId
			hitKey
			id
			name
			oem
			total
			stockType
		}
	}
`;

export const GET_HISTORY_PRODUCT_SEARCH = gql`
	query {
		productHitHistory {
			brand
			dateCreate
			id
			name
			oem
			productId
		}
	}
`;

export const GET_PROFILE = gql`
	query {
		profile {
			accountId
			email
			role
			componentRights {
				id
				name
			}
		}
	}
`;

export const GET_ACCOUNT_SEARCH = gql`
	query Query($query: String!) {
		accountSearch(query: $query) {
			id
			email
			clientName
		}
	}
`;

export const GET_PRODUCTS_SEARCH = gql`
	query Query($filter: ProductFilterInput) {
		products(filter: $filter) {
			id
			oem
			name
			brand {
				id
				code
				name
			}
		}
	}
`;
