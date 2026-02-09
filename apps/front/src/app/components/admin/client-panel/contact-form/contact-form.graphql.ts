import { gql } from '@apollo/client';
import { ContactOutput } from '@common/back-gql/graphql';

export const GET_CONTACT = gql`
	query GetContact($id: Int!) {
		contact(id: $id) {
			id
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
