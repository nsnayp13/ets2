import { gql } from 'apollo-angular';

/**
 * Запрос продуктов лояльности для аккаунта.
 * Сувениры Wirksam — фильтруются на клиенте по basketProgram === true.
 * Товары за баллы — по basketProgram === false.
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
      price
      fileIds
      files {
        id
        filepath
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
