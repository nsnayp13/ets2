import { gql } from 'apollo-angular';

/**
 * GraphQL-запрос для получения полной информации о товаре и его офферах.
 * Параметры: productId, hitId (опционально — при отсутствии hit создаётся по клику), basketId (опционально).
 */
export const GET_PRODUCT_OFFER = gql`
  query NEW_ProductOffer($productId: Float!, $hitId: Int, $basketId: Float) {
    productOffer(productId: $productId, hitId: $hitId, basketId: $basketId) {
      inCatalogs
      product {
        id
        brand
        oem
        name
        groupId
      }
      offers {
        id
        productId
        name
        brand
        crossGroupId
        rest
        inSale
        inCatalogs
        isActual
        loyaltyScope
        multyQty
        oem
        weight
        pricelist {
          id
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
        # Временно закомментировано: basketItem приходит через overlay из BasketStore на фронте (single source of truth + WebSocket)
        # basketItem {
        #   id
        #   quantity
        #   price
        #   sum
        #   avia
        #   name
        #   isActual
        # }
      }
      kits {
        id
        brand
        oem
        name
        groupId
        stockType
        items {
          id
          brand
          oem
          name
          groupId
          qty
          stockType
        }
      }
      images {
        id
        path
        productId
      }
      alternatives {
        id
        brand
        oem
        name
        groupId
      }
      complexReplaces {
        id
        name
        products {
          productsFrom {
            brand
            groupId
            id
            isSource
            name
            oem
            qty
            searchEnabled
            stockType
          }
          productsTo {
            brand
            groupId
            id
            isSource
            name
            oem
            qty
            searchEnabled
            stockType
          }
        }
        description
        userId
      }
      associated {
        id
        brand
        oem
        name
        groupId
      }
    }
  }
`;
