import { gql } from 'apollo-angular';

export const OFFER_REQUEST_FRAGMENT = gql`
	fragment OfferRequestFragment on OfferRequestOutput {
		id
		title
		dateCreate
		dateModified
		accountId
		basketId
		orderId
		status
	}
`;

export const OFFER_REQUEST_ITEM_FRAGMENT = gql`
	fragment OfferRequestItemFragment on OfferRequestItemOutput {
		id
		offerRequestId
		productId
		hitId
		quantity
		order
		dateCreate
		product {
			id
			oem
			name
			brand {
				id
				name
				code
			}
		}
	}
`;

export const OFFER_REQUEST_MESSAGE_FRAGMENT = gql`
	fragment OfferRequestMessageFragment on OfferRequestMessageOutput {
		id
		offerRequestId
		role
		content
		attachmentType
		attachmentUrl
		dateCreate
	}
`;
