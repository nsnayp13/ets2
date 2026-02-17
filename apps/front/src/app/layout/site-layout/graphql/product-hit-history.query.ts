import { gql } from 'apollo-angular';

/**
 * GraphQL-запрос истории поиска товаров пользователя.
 * Используется в header для кнопки "История поиска" (только для авторизованных).
 */
export const GET_PRODUCT_HIT_HISTORY = gql`
  query ProductHitHistory {
    productHitHistory {
      brand
      dateCreate
      id
      name
      oem
      productId
    }
  }
`;
