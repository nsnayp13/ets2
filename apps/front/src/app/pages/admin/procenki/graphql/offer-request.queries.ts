import { gql } from 'apollo-angular';
import {
	OFFER_REQUEST_FRAGMENT,
	OFFER_REQUEST_ITEM_FRAGMENT,
	OFFER_REQUEST_MESSAGE_FRAGMENT,
} from './offer-request.fragments';

export const GET_OFFER_REQUEST = gql`
	${OFFER_REQUEST_FRAGMENT}
	${OFFER_REQUEST_ITEM_FRAGMENT}
	${OFFER_REQUEST_MESSAGE_FRAGMENT}
	query GetOfferRequest($id: Int!) {
		offerRequest(id: $id) {
			...OfferRequestFragment
			basket {
				id
				sum
				title
			}
			items {
				...OfferRequestItemFragment
			}
			messages(limit: 1000) {
				...OfferRequestMessageFragment
			}
		}
	}
`;

export const GET_OFFER_REQUESTS = gql`
	${OFFER_REQUEST_FRAGMENT}
	query GetOfferRequests($filter: OfferRequestFilterInput) {
		offerRequests(filter: $filter) {
			...OfferRequestFragment
		}
	}
`;
