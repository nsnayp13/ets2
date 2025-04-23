import { gql } from 'apollo-angular';

export const GET_CONTACTSSIG = gql`
	query {
		partners {
			id
			title
		}
	}
`;

/*export const GET_CONTACTSSIG = gql`
  query GetContactsSig {
    ContactsSig {
      id
      name
    }
  }
`;*/

export const CREATE_CONTACTSSIG = gql`
	mutation CreateContactsSig($input: CreateContactsSigInput!) {
		createContactsSig(input: $input) {
			id
			name
		}
	}
`;

export const UPDATE_CONTACTSSIG = gql`
	mutation UpdateContactsSig($id: ID!, $input: UpdateContactsSigInput!) {
		updateContactsSig(id: $id, input: $input) {
			id
			name
		}
	}
`;

export const DELETE_CONTACTSSIG = gql`
	mutation DeleteContactsSig($id: ID!) {
		deleteContactsSig(id: $id) {
			id
		}
	}
`;
