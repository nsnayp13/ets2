import { gql } from 'apollo-angular';

export const BASKET_OFFERS_FRAGMENT = gql`
	fragment BasketOffers on OfferCalculated {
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
		dimensions {
			width
			height
			depth
		}
		basketItem {
			id
			quantity
			dateCreate
			price
			sum
			isActual
			avia
			hitId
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
	}
`;

export const GET_BASKETS = gql`
	${BASKET_OFFERS_FRAGMENT}
	query GetBaskets {
		baskets {
			id
			title
			sum
			offers {
				...BasketOffers
			}
		}
	}
`;
