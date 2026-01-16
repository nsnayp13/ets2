import { gql } from 'apollo-angular';

/**
 * Подписка на новые сообщения в чате проценки
 */
export const OFFER_REQUEST_MESSAGE_ADDED = gql`
	subscription OfferRequestMessageAdded($offerRequestId: Int!) {
		offerRequestMessageAdded(offerRequestId: $offerRequestId) {
			id
			offerRequestId
			role
			content
			attachmentType
			attachmentUrl
			dateCreate
		}
	}
`;

/**
 * Подписка на изменения товаров в проценке
 */
export const OFFER_REQUEST_ITEM_CHANGED = gql`
	subscription OfferRequestItemChanged($offerRequestId: Int!) {
		offerRequestItemChanged(offerRequestId: $offerRequestId) {
			id
			offerRequestId
			productId
			hitId
			quantity
			order
			dateCreate
			action
		}
	}
`;

/**
 * Объединенная подписка на события проценки (сообщения, товары и статусы)
 */
export const OFFER_REQUEST_EVENT = gql`
	subscription OfferRequestEvent($offerRequestId: Int!) {
		offerRequestEvent(offerRequestId: $offerRequestId) {
			type
			offerRequestId
			message {
				id
				offerRequestId
				role
				content
				attachmentType
				attachmentUrl
				dateCreate
			}
			item {
				id
				offerRequestId
				productId
				hitId
				quantity
				order
				dateCreate
				action
			}
			status {
				offerRequestId
				status
				message
				action
			}
		}
	}
`;
