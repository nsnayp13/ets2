import { gql } from '@apollo/client';
import { ContactOutput } from '@common/back-gql/graphql';

export const GET_CONTACT = gql`
	query GetContact($id: Int!) {
		contact(id: $id) {
			id
			client {
				id
			}
			name
			secondName
			lastName
			position
			enabled
			phones {
				id
				phoneNumber
				ext
			}
		}
	}
`;

export const CREATE_CONTACT = gql`
	mutation CreateContact($input: ContactCreateInput!) {
		createContact(input: $input) {
			id
			client {
				id
			}
			name
			secondName
			lastName
			position
			enabled
			phones {
				id
				phoneNumber
				ext
			}
		}
	}
`;

export const UPDATE_CONTACT = gql`
	mutation UpdateContact($input: ContactUpdateInput!) {
		updateContact(input: $input) {
			id
			client {
				id
			}
			name
			secondName
			lastName
			position
			enabled
			phones {
				id
				phoneNumber
				ext
			}
		}
	}
`;

export interface GetContactResponse {
	contact: ContactOutput | null;
}

export interface CreateContactResponse {
	createContact: ContactOutput;
}

export interface UpdateContactResponse {
	updateContact: ContactOutput;
}
