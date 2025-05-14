import { gql } from 'apollo-angular';

export const GET_CONTACTS = gql`
	query {
		partners {
			id
			address
			email
			map
			shortName
			telephone
			title
			warehouseCode
			workTime
		}
	}
`;

/*export const GET_CONTACTS = gql`
  query GetContacts {
    Contacts {
      id
      name
    }
  }
`;*/

export const CREATE_CONTACTS = gql`
	mutation CreateContacts($input: CreateContactsInput!) {
		createContacts(input: $input) {
			id
			name
		}
	}
`;

export const UPDATE_CONTACTS = gql`
	mutation UpdateContacts($id: ID!, $input: UpdateContactsInput!) {
		updateContacts(id: $id, input: $input) {
			id
			name
		}
	}
`;

export const DELETE_CONTACTS = gql`
	mutation DeleteContacts($id: ID!) {
		deleteContacts(id: $id) {
			id
		}
	}
`;
