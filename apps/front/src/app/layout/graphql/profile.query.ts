import { gql } from 'apollo-angular';

/**
 * GraphQL-запрос для получения профиля текущего пользователя.
 * Повторяет GET_PROFILE из shared/graphql/profile/profile.query.ts.
 */
export const GET_PROFILE = gql`
  query NEW_profile {
    profile {
      accountId
      email
      role
      componentRights {
        id
        name
      }
    }
  }
`; 
