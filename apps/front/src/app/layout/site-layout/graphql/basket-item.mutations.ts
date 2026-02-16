import { gql } from 'apollo-angular';

/**
 * Мутации добавления и удаления позиции в корзине (бизнес-правила как в shared).
 */
export const ADD_ITEM_TO_BASKET = gql`
  mutation LayoutBasketAddItem(
    $basketId: Float!
    $offerId: Float!
    $hitId: Float!
    $qty: Float!
    $price: Float!
    $avia: Boolean
  ) {
    basketAddItem(
      basketId: $basketId
      offerId: $offerId
      hitId: $hitId
      qty: $qty
      price: $price
      avia: $avia
    ) {
      id
      quantity
      price
      avia
      name
      productId
      sum
      isActual
      dateCreate
    }
  }
`;

export const REMOVE_ITEM_FROM_BASKET = gql`
  mutation LayoutBasketRemoveItem($basketId: Float!, $offerId: Float!) {
    basketRemoveItem(basketId: $basketId, offerId: $offerId)
  }
`;

/** Обновление позиции в корзине (количество, цена, авиа). qty=0 — удаление позиции. */
export const UPDATE_BASKET_ITEM = gql`
  mutation LayoutBasketUpdateItem(
    $itemId: Float!
    $price: Float!
    $qty: Float!
    $avia: Boolean
  ) {
    basketUpdateItem(itemId: $itemId, price: $price, qty: $qty, avia: $avia) {
      id
      quantity
      price
      avia
      name
      sum
    }
  }
`;
