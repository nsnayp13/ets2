import { gql } from 'apollo-angular';

/**
 * Мутация удаления корзины.
 */
export const BASKET_DELETE = gql`
	mutation LayoutBasketDelete($basketId: Float!) {
		basketDelete(basketId: $basketId)
	}
`;
