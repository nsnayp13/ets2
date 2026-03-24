import { gql } from 'apollo-angular';

export const GET_BASKET = gql`
	query Basket($id: Float!) {
		basket(id: $id) {
			id
			title
			active
			visible
			status
			dc
			ownerId
			numberListId
			offers {
				id
				productId
				name
				brand
				crossGroupId
				rest
				inSale
				isActual
				loyaltyScope
				multyQty
				oem
				weight
				dimensions {
					width
					height
					depth
				}
			}
		}
	}
`;

export const GET_PRODUCT_SEARCH = gql`
	query ProductSearch($query: String!, $type: Float) {
		productSearch(query: $query, type: $type) {
			id
			brand
			oem
			name
			hitId
			hitKey
			total
			stockType
		}
	}
`;

export const GET_PRODUCT_OFFER = gql`
	query ProductOffer($productId: Float!, $hitId: Float!, $basketId: Float) {
		productOffer(productId: $productId, hitId: $hitId, basketId: $basketId) {
			product {
				id
				brand
				oem
				name
				groupId
			}
			offers {
				id
				productId
				name
				brand
				crossGroupId
				rest
				inSale
				isActual
				loyaltyScope
				multyQty
				oem
				weight
				dimensions {
					width
					height
					depth
				}
				pricelist {
					id
					isEts
					name
					shortName
					probability
				}
				prices {
					price
					specialPrice
					priceOrigin
					rivalPrices {
						name
						price
					}
				}
				delivery {
					srok
					aviaSrok
					aviaPrice
				}
				basketItem {
					id
					quantity
					price
					sum
					avia
					name
					isActual
				}
			}
			kits {
				id
				brand
				oem
				name
				groupId
				items {
					id
					brand
					oem
					name
					groupId
					qty
				}
			}
			images {
				id
				path
				productId
			}
			alternatives {
				id
				brand
				oem
				name
				groupId
			}
			complexReplaces {
				id
				name
				products {
					productsFrom {
						brand
						groupId
						id
						isSource
						name
						oem
						qty
						searchEnabled
						stockType
					}
					productsTo {
						brand
						groupId
						id
						isSource
						name
						oem
						qty
						searchEnabled
						stockType
					}
				}
				description
				userId
			}
			associated {
				id
				brand
				oem
				name
				groupId
			}
			product {
				brand
				groupId
				id
				name
				oem
			}
		}
	}
`;

export const GET_OFFERS = gql`
	query OffersCalculated(
		$productId: Float!
		$hitId: Float!
		$basketId: Float
		$inStock: Boolean
		$pricelistIds: [Float!]
		$productIdOnly: Float
	) {
		offersCalculated(
			productId: $productId
			hitId: $hitId
			basketId: $basketId
			inStock: $inStock
			pricelistIds: $pricelistIds
			productIdOnly: $productIdOnly
		) {
			id
			productId
			name
			brand
			crossGroupId
			rest
			inSale
			isActual
			loyaltyScope
			multyQty
			oem
			weight
			dimensions {
				width
				height
				depth
			}
			hitId
			pricelist {
				id
				isEts
				name
				shortName
				probability
			}
			prices {
				price
				specialPrice
				priceOrigin
				rivalPrices {
					name
					price
				}
			}
			delivery {
				srok
				aviaSrok
				aviaPrice
			}
			basketItem {
				id
				quantity
				price
				sum
				avia
				name
				isActual
			}
		}
	}
`;

// Для получение аналогов
export const GET_PRODUCT_CROSSES = gql`
	query GetProductCrosses($productId: Int!, $hasCatalogs: Boolean) {
		product(id: $productId) {
			id
			name
			brand {
				code
			}
			oem
			crosses(filter: { hasCatalogs: $hasCatalogs }) {
				id
				name
				brand {
					code
				}
				oem
			}
		}
	}
`;
