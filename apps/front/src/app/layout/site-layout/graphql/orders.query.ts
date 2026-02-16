import { gql } from 'apollo-angular';

/**
 * Запрос заказов текущего аккаунта (ordersAccountCtx).
 */
export const GET_ORDERS = gql`
  query GetOrders {
    ordersAccountCtx {
      id
      dateCreate
      comment
      sum
      items {
        id
        name
        brand
        oem
        productId
        offerId
        price
        qty
      }
    }
  }
`;
