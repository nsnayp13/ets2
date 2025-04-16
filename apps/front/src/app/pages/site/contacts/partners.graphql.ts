import { gql } from 'apollo-angular';

export const GET_PARTNERS = gql`
  query {
    partners {
      id
      title
    }
  }
`;
