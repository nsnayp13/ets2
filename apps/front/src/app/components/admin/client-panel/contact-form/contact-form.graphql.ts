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

export interface GetContactResponse {
	contact: ContactOutput | null;
}
