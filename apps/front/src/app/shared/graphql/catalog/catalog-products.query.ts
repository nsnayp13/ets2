import { gql } from 'apollo-angular';

export const GET_CATALOG_PRODUCTS = gql`
	query GetCatalogProducts($catalogLevelId: Int!) {
		catalogProducts(catalogLevelId: $catalogLevelId) {
			brand
			catalogLevelId
			catalogProductId
			description
			id
			images {
				link
				description
			}
			info
			isActual
			name
			oem
			originalProductId
			originalProductNumber
			placemarkHeight
			placemarkWidth
			placemarkX
			placemarkY
			positionNumber
			productId
			productIdInt
			productNumber
			qty
			stockType
			url
		}
	}
`;
