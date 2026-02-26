import { gql } from 'apollo-angular';

export const LOYALTY_PRODUCT_QUERY = gql`
	query LoyaltyProduct($id: Int!) {
		loyaltyProduct(id: $id) {
			id
			name
			description
			price
			typeId
			enabled
			selfmade
			onOrder
			basketProgram
			basketProgramMinSum
			max
			fileIds
			products {
				id
				productId
				param
			}
		}
	}
`;

export const PRODUCTS_SEARCH_QUERY = gql`
	query ProductsSearch($filter: ProductFilterInput) {
		products(filter: $filter) {
			id
			oem
			name
		}
	}
`;

export const CREATE_LOYALTY_PRODUCT = gql`
	mutation CreateLoyaltyProduct($input: LoyaltyProductCreateInput!) {
		createLoyaltyProduct(input: $input) {
			id
			name
		}
	}
`;

export const UPDATE_LOYALTY_PRODUCT = gql`
	mutation UpdateLoyaltyProduct($input: LoyaltyProductUpdateInput!) {
		updateLoyaltyProduct(input: $input) {
			id
			name
		}
	}
`;
