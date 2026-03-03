import { gql } from 'apollo-angular';

export const GET_PRODUCT = gql`
	query GetProduct($filter: ProductFilterInput) {
		products(filter: $filter) {
			id
			oem
			name
			brand {
				id
				code
				name
			}
			images {
				id
				path
				productId
			}
			params {
				id
				name
				value
				productId
			}
		}
	}
`;
