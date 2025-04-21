import { gql } from 'apollo-angular';

export const GET_COMP = gql`
	query {
		partners {
			id
			title
		}
	}
`;

/*export const GET_COMP = gql`
  query GetComp {
    Comp {
      id
      name
    }
  }
`;*/

export const CREATE_COMP = gql`
	mutation CreateComp($input: CreateCompInput!) {
		createComp(input: $input) {
			id
			name
		}
	}
`;

export const UPDATE_COMP = gql`
	mutation UpdateComp($id: ID!, $input: UpdateCompInput!) {
		updateComp(id: $id, input: $input) {
			id
			name
		}
	}
`;

export const DELETE_COMP = gql`
	mutation DeleteComp($id: ID!) {
		deleteComp(id: $id) {
			id
		}
	}
`;
