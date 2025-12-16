import { gql } from 'apollo-angular';
import { OFFER_REQUEST_FRAGMENT, OFFER_REQUEST_ITEM_FRAGMENT } from './offer-request.fragments';

export const CREATE_OFFER_REQUEST = gql`
	${OFFER_REQUEST_FRAGMENT}
	mutation CreateOfferRequest($input: CreateOfferRequestInput!) {
		createOfferRequest(input: $input) {
			...OfferRequestFragment
		}
	}
`;

export const UPDATE_OFFER_REQUEST = gql`
	${OFFER_REQUEST_FRAGMENT}
	mutation UpdateOfferRequest($id: Int!, $input: UpdateOfferRequestInput!) {
		updateOfferRequest(id: $id, input: $input) {
			...OfferRequestFragment
		}
	}
`;

export const DELETE_OFFER_REQUEST = gql`
	mutation DeleteOfferRequest($id: Int!) {
		deleteOfferRequest(id: $id)
	}
`;

export const ADD_OFFER_REQUEST_ITEM = gql`
	${OFFER_REQUEST_ITEM_FRAGMENT}
	mutation AddOfferRequestItem($input: CreateOfferRequestItemInput!) {
		addOfferRequestItem(input: $input) {
			...OfferRequestItemFragment
		}
	}
`;

export const UPDATE_OFFER_REQUEST_ITEM = gql`
	${OFFER_REQUEST_ITEM_FRAGMENT}
	mutation UpdateOfferRequestItem($id: Int!, $input: UpdateOfferRequestItemInput!) {
		updateOfferRequestItem(id: $id, input: $input) {
			...OfferRequestItemFragment
		}
	}
`;

export const REMOVE_OFFER_REQUEST_ITEM = gql`
	mutation RemoveOfferRequestItem($id: Int!) {
		removeOfferRequestItem(id: $id)
	}
`;

export const SEND_OFFER_REQUEST_MESSAGE = gql`
	mutation SendOfferRequestMessage($input: SendOfferRequestMessageInput!) {
		sendOfferRequestMessage(input: $input)
	}
`;
