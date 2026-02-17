import { gql } from 'apollo-angular';

/**
 * Запрос продуктов лояльности для аккаунта.
 * Сувениры Wirksam — фильтруются на клиенте по basketProgram === true.
 */
export const GET_WIRKSAM_SOUVENIRS = gql`
  query GetWirksamSouvenirs {
    loyaltyProductsAccountCtx {
      id
      name
      description
      typeId
      basketProgram
      basketProgramMinSum
      images {
        id
        path
      }
      products {
        id
        param
        offers {
          srok
        }
      }
    }
  }
`;
