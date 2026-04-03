import { gql } from 'apollo-angular';
import { PriceListUploadProductPageOutput } from '../../../../../../common/back-gql/graphql';

/** Постраничная выборка для грида (веб-компонент DevExtreme); старый запрос priceListUploadProducts в API не трогаем */
export const GET_PRICE_LIST_UPLOAD_PRODUCTS_PAGE = gql`
	query GetPriceListUploadProductsPage($filter: PriceListUploadProductPageFilterInput!) {
		priceListUploadProductsPage(filter: $filter) {
			totalCount
			items {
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
	}
`;

export interface GetPriceListUploadProductsPageResult {
	priceListUploadProductsPage: PriceListUploadProductPageOutput;
}
