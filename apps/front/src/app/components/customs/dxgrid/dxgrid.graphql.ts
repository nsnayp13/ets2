import { gql } from 'apollo-angular';

export const GET_DXGRID = gql`
	query {
		partners {
			id
			title
		}
	}
`;

/*export const GET_DXGRID = gql`
  query GetDxgrid {
    Dxgrid {
      id
      name
    }
  }
`;*/

export const CREATE_DXGRID = gql`
	mutation CreateDxgrid($input: CreateDxgridInput!) {
		createDxgrid(input: $input) {
			id
			name
		}
	}
`;

export const UPDATE_DXGRID = gql`
	mutation UpdateDxgrid($id: ID!, $input: UpdateDxgridInput!) {
		updateDxgrid(id: $id, input: $input) {
			id
			name
		}
	}
`;

export const DELETE_DXGRID = gql`
	mutation DeleteDxgrid($id: ID!) {
		deleteDxgrid(id: $id) {
			id
		}
	}
`;
