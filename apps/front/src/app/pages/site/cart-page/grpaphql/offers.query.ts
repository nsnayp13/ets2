import { gql } from 'apollo-angular';

export const GET_OFFERS_BY_BASKET = gql`
	query GetOffers($basketId: ID!) {
		offersCalculated(basketId: $basketId) {
			id
			productId
			name
			brand
			crossGroupId
			rest
			inSale
			loyaltyScope
		}
	}
`;
