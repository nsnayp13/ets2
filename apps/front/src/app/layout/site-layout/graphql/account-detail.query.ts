import { gql } from 'apollo-angular';

/**
 * GraphQL-запрос для получения деталей аккаунта по id.
 * Повторяет существующий ACCOUNT_DETAIL из shared/graphql/profile/profile.query.ts.
 */
export const ACCOUNT_DETAIL_QUERY = gql`
  query NEW_account($id: Float!) {
    accountDetail(id: $id) {
      active
      apiEnabled
      clientName
      complexEnabled
      email
      id
      minOrderSum
    }
  }
`;
