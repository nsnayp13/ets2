import { gql } from 'apollo-angular';

export const GET_CATALOG_TREE = gql`
	query getCatalogTree($limit: Int, $productId: String, $hitId: Int) {
		catalogLevels(limit: $limit, productId: $productId, hitId: $hitId) {
			catalogLevelTypeId
			hitsCount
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
