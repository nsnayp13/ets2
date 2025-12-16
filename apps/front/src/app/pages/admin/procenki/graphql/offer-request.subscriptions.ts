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
