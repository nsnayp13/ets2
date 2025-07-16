import { gql } from 'apollo-angular';

export const GET_OFFERS_BY_BASKET = gql`
	query GetOffers($basketId: ID!) {
		offers(basketId: $basketId) {
			id
			title
			# добавьте другие нужные поля
		}
	}
`;
