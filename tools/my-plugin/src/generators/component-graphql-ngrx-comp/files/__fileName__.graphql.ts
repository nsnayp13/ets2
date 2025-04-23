import { gql } from 'apollo-angular';

export const GET_<%= className.toUpperCase() %> = gql`
  query {
    <%= nameQuery %> {
      id
      title
    }
  }
`;

/*export const GET_<%= className.toUpperCase() %> = gql`
  query Get<%= className %> {
    <%= className %> {
      id
      name
    }
  }
`;*/


export const CREATE_<%= className.toUpperCase() %> = gql`
  mutation Create<%= className %>($input: Create<%= className %>Input!) {
    create<%= className %>(input: $input) {
      id
      name
    }
  }
`;

export const UPDATE_<%= className.toUpperCase() %> = gql`
  mutation Update<%= className %>($id: ID!, $input: Update<%= className %>Input!) {
    update<%= className %>(id: $id, input: $input) {
      id
      name
    }
  }
`;

export const DELETE_<%= className.toUpperCase() %> = gql`
  mutation Delete<%= className %>($id: ID!) {
    delete<%= className %>(id: $id) {
      id
    }
  }
`;
