import { gql } from 'apollo-angular';

export const GET_CATALOG_TREE = gql`
	query getCatalogTree($limit: Int, $productId: String) {
		catalogLevels(limit: $limit, productId: $productId) {
			catalogLevelTypeId
			description
			hasChild
			id
			imagePath
			isFoundProduct
			name
			parentId
			productId
			productNumber
			topId
			url
		}
	}
`;
