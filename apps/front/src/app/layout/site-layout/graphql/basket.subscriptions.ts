import { gql } from 'apollo-angular';

/** Фрагмент оффера корзины (как в GET_BASKETS) для подписок add/update */
const OFFER_CALCULATED_FIELDS = gql`
	fragment OfferCalculatedBasketFields on OfferCalculated {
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
			price
			sum
			isActual
			avia
			hitId
		}
		pricelist {
			id
			departmentId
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

/**
 * Подписка на добавление товара в корзину. Payload — полная модель оффера с basketItem.
 */
export const BASKET_ITEM_ADDED = gql`
	${OFFER_CALCULATED_FIELDS}
	subscription BasketItemAdded($basketId: Int) {
		basketItemAdded(basketId: $basketId) {
			accountId
			basketId
			offer {
				...OfferCalculatedBasketFields
			}
		}
	}
`;

/**
 * Подписка на удаление товара из корзины. Payload — basketItemId, basketId, offerId.
 */
export const BASKET_ITEM_REMOVED = gql`
	subscription BasketItemRemoved($basketId: Int) {
		basketItemRemoved(basketId: $basketId) {
			accountId
			basketItemId
			basketId
			offerId
		}
	}
`;

/**
 * Подписка на обновление товара в корзине. Payload — полная модель оффера с basketItem.
 */
export const BASKET_ITEM_UPDATED = gql`
	${OFFER_CALCULATED_FIELDS}
	subscription BasketItemUpdated($basketId: Int) {
		basketItemUpdated(basketId: $basketId) {
			accountId
			basketId
			offer {
				...OfferCalculatedBasketFields
			}
		}
	}
`;

/**
 * Подписка на добавление корзины. Payload — полная модель корзины.
 */
export const BASKET_ADDED = gql`
	${OFFER_CALCULATED_FIELDS}
	subscription BasketAdded($accountId: Int) {
		basketAdded(accountId: $accountId) {
			accountId
			basket {
				id
				title
				sum
				dc
				offers {
					...OfferCalculatedBasketFields
				}
			}
		}
	}
`;

/**
 * Подписка на удаление корзины. Payload — basketId и accountId.
 */
export const BASKET_REMOVED = gql`
	subscription BasketRemoved($accountId: Int) {
		basketRemoved(accountId: $accountId) {
			accountId
			basketId
		}
	}
`;
