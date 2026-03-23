import { gql } from 'apollo-angular';
import { PriceListUploadProductOutput } from '../../../../../../common/back-gql/graphql';

export const GET_PRICE_LIST_UPLOAD_PRODUCTS = gql`
	query GetPriceListUploadProducts($filter: PriceListUploadProductFilterInput!) {
		priceListUploadProducts(filter: $filter) {
			id
			name
			qty
			price
			priceWithMarkup
			productId
			product {
				oem
				brand {
					name
				}
			}
		}
	}
`;

export interface GetPriceListUploadProductsResult {
	priceListUploadProducts: PriceListUploadProductOutput[];
}
