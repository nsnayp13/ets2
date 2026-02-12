import { gql } from 'apollo-angular';

/**
 * Мутация создания новой корзины.
 */
export const CREATE_BASKET = gql`
  mutation LayoutCreateBasket($title: String!, $visible: Boolean!) {
    createBasket(title: $title, visible: $visible) {
      id
      title
      visible
      active
      status
      dc
      ownerId
      numberListId
    }
  }
`;
