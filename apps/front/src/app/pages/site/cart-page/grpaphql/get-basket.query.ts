import { gql } from 'apollo-angular';

export const GET_BASKET = gql`
	query GetBasket($id: Float!) {
		basket(id: $id) {
			id
			offers {
				id
				productId
				name
				brand
				crossGroupId
				rest
				inSale
				loyaltyScope
				multyQty
				oem
				weight
				basketItem {
					id
					quantity
					dateCreate
					price
					sum
					isActual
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
					avia
				}
			}
			sum
		}
	}
`;
