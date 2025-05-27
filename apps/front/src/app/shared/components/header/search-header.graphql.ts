import { gql } from 'apollo-angular';

export const GET_PRODUCT_SEARCH = gql`
	query Query($query: String!) {
		productSearch(query: $query) {
			brand
			crossInPartner
			crossInStock
			department
			hitId
			hitKey
			id
			name
			oem
			productInPartner
			productInStock
			total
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
