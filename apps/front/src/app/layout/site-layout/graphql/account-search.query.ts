import { gql } from 'apollo-angular';

/**
 * GraphQL-запрос поиска аккаунтов (клиентов).
 * Используется в меню пользователя для входа под другим аккаунтом (MANAGER).
 */
export const GET_ACCOUNT_SEARCH = gql`
  query LayoutAccountSearch($query: String!) {
    accountSearch(query: $query) {
      id
      email
      clientName
    }
  }
`;
