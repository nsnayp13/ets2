import { gql } from 'apollo-angular';

/**
 * Оптимизированный запрос только offers (без kits, images, alternatives).
 * Используется при клике на kit — перезагружает только предложения.
 */
export const GET_OFFERS_CALCULATED = gql`
  query LayoutOffersCalculated(
    $productId: Float!
    $hitId: Float!
    $basketId: Float
    $inStock: Boolean
    $pricelistIds: [Float!]
    $productIdOnly: Float
  ) {
    offersCalculated(
      productId: $productId
      hitId: $hitId
      basketId: $basketId
      inStock: $inStock
      pricelistIds: $pricelistIds
      productIdOnly: $productIdOnly
    ) {
      id
      productId
      name
      brand
      crossGroupId
      rest
      inSale
      isActual
      loyaltyScope
      multyQty
      oem
      weight
      dimensions {
        width
        height
        depth
      }
      hitId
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
  }
`;
