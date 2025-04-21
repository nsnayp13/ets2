import { gql } from 'apollo-angular';

export const GET_CONTACTSCOMP2 = gql`
	query {
		partners {
			id
			title
		}
	}
`;

/*export const GET_CONTACTSCOMP2 = gql`
  query GetContactsComp2 {
    ContactsComp2 {
      id
      name
    }
  }
`;*/

export const CREATE_CONTACTSCOMP2 = gql`
	mutation CreateContactsComp2($input: CreateContactsComp2Input!) {
		createContactsComp2(input: $input) {
			id
			name
		}
	}
`;

export const UPDATE_CONTACTSCOMP2 = gql`
	mutation UpdateContactsComp2($id: ID!, $input: UpdateContactsComp2Input!) {
		updateContactsComp2(id: $id, input: $input) {
			id
			name
		}
	}
`;

export const DELETE_CONTACTSCOMP2 = gql`
	mutation DeleteContactsComp2($id: ID!) {
		deleteContactsComp2(id: $id) {
			id
		}
	}
`;
