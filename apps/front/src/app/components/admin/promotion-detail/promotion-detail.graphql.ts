import { gql } from 'apollo-angular';

export const GET_PROMOTION_PRODUCTS_BY_IDS = gql`
	query GetPromotionProductsByIds($filter: ProductFilterInput!) {
		products(filter: $filter) {
			id
			oem
			name
			brand {
				name
			}
		}
	}
`;

export interface PromotionProductGqlRow {
	id: string | number;
	oem: string;
	name?: string | null;
	brand?: { name: string } | null;
}

export interface GetPromotionProductsByIdsResult {
	products: PromotionProductGqlRow[];
}
