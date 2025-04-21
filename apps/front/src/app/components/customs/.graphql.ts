import { gql } from 'apollo-angular';

export const GET_ = gql`
	query {
		partners {
			id
			title
		}
	}
`;

/*export const GET_ = gql`
  query Get {
     {
      id
      name
    }
  }
`;*/

export const CREATE_ = gql`
	mutation Create($input: CreateInput!) {
		create(input: $input) {
			id
			name
		}
	}
`;

export const UPDATE_ = gql`
	mutation Update($id: ID!, $input: UpdateInput!) {
		update(id: $id, input: $input) {
			id
			name
		}
	}
`;

export const DELETE_ = gql`
	mutation Delete($id: ID!) {
		delete(id: $id) {
			id
		}
	}
`;
