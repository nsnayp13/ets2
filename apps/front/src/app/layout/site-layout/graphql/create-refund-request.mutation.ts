import { gql } from 'apollo-angular';

/**
 * Мутация создания черновика заявки на возврат.
 */
export const CREATE_REFUND_REQUEST = gql`
	mutation CreateRefundRequest($input: RefundRequestCreateInput!) {
		createRefundRequest(input: $input) {
			id
			uuid
			statusId
			isDraft
		}
	}
`;
