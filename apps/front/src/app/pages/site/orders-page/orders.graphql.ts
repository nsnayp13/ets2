import { gql } from 'apollo-angular';

export const GET_ORDERS = gql`
	query {
		ordersAccountCtx {
			id
			sum
			comment
			items {
				brand
				id
				name
				oem
				offerId
				price
				priceId
				productId
				qty
			}
		}
	}
`;
