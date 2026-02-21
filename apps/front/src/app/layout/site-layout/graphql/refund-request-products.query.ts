import { gql } from 'apollo-angular';

/** Товары заявки на возврат (позиции, заявленные к возврату). */
export const GET_REFUND_REQUEST_PRODUCTS = gql`
	query GetRefundRequestProducts($refundRequestId: Float!) {
		refundRequestProducts(refundRequestId: $refundRequestId) {
			article
			name
			qty
			price
			gtd
		}
	}
`;
