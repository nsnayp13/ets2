import { gql } from 'apollo-angular';

/**
 * GraphQL-запрос для получения списка корзин с полным содержимым.
 * Повторяет GET_BASKETS из components/cart/baskets.query.ts.
 */
export const GET_BASKETS = gql`
  query NEW_GetBaskets {
    baskets {
      id
      title
      sum
      dc
      offers {
        id
        productId
        name
        brand
        crossGroupId
        rest
        inSale
        loyaltyScope
        multyQty
        oem
        weight
        dimensions {
          width
          height
          depth
        }
        basketItem {
          id
          quantity
          dateCreate
          price
          sum
          isActual
          avia
          hitId
        }
        pricelist {
          id
          departmentId
          isEts
          name
          shortName
          probability
        }
        prices {
          price
          specialPrice
          priceOrigin
          rivalPrices {
            name
            price
          }
        }
        delivery {
          srok
          aviaSrok
          aviaPrice
        }
      }
    }
  }
`;
