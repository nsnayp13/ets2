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
	mutation basketAddItem(
		$basketId: Float!
		$offerId: Float!
		$hitId: Float!
		$qty: Float!
		$price: Float!
		$avia: Boolean
	) {
		addItemToBasket(
			basketId: $basketId
			offerId: $offerId
			hitId: $hitId
			qty: $qty
			price: $price
			avia: $avia
		)
	}
`;

export const REMOVE_ITEM_FROM_BASKET = gql`
	mutation BasketRemoveItem($basketId: Float!, $offerId: Float!) {
		basketRemoveItem(basketId: $basketId, offerId: $offerId)
	}
`;

export const UPDATE_ITEM_QUANTITY = gql`
	mutation BasketUpdateItemQuantity(
		$itemId: Float!
		$price: Float!
		$qty: Float!
		$avia: Boolean
	) {
		basketUpdateItem(itemId: $itemId, price: $price, qty: $qty, avia: $avia)
	}
`;

export const UPDATE_ITEM = gql`
	mutation BasketUpdateItem($itemId: Float!, $price: Float!, $qty: Float!, $avia: Boolean) {
		basketUpdateItem(itemId: $itemId, price: $price, qty: $qty, avia: $avia)
	}
`;
