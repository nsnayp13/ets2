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
			basketProgram
			basketProgramMinSum
			max
			products {
				id
				productId
				param
			}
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
