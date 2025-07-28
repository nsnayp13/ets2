import { gql } from 'apollo-angular';

export const CREATE_BASKET = gql`
	mutation CreateBasket($title: String!, $visible: Boolean!) {
		createBasket(title: $title, visible: $visible) {
			id
			title
			visible
			active
			status
			dc
			ownerId
			numberListId
		}
	}
`;

export const ADD_ITEM_TO_BASKET = gql`
	mutation AddItemToBasket(
		$basketId: Float!
		$offerId: Float!
		$hitId: Float!
		$qty: Float!
		$price: Float!
	) {
		addItemToBasket(
			basketId: $basketId
			offerId: $offerId
			hitId: $hitId
			qty: $qty
			price: $price
		)
	}
`;
