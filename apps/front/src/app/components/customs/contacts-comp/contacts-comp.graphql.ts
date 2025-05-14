import { gql } from 'apollo-angular';

export const GET_CONTACTSCOMP = gql`
	query {
		partners {
			id
			title
		}
	}
`;

/*export const GET_CONTACTSCOMP = gql`
  query GetContactsComp {
    ContactsComp {
      id
      name
    }
  }
`;*/

export const CREATE_CONTACTSCOMP = gql`
	mutation CreateContactsComp($input: CreateContactsCompInput!) {
		createContactsComp(input: $input) {
			id
			name
		}
	}
`;

export const UPDATE_CONTACTSCOMP = gql`
	mutation UpdateContactsComp($id: ID!, $input: UpdateContactsCompInput!) {
		updateContactsComp(id: $id, input: $input) {
			id
			name
		}
	}
`;

export const DELETE_CONTACTSCOMP = gql`
	mutation DeleteContactsComp($id: ID!) {
		deleteContactsComp(id: $id) {
			id
		}
	}
`;
