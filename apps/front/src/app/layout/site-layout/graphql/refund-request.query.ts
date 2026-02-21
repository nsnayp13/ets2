import { gql } from 'apollo-angular';

/** Запрос одной заявки на возврат по id (для страницы заявки). */
export const GET_REFUND_REQUEST = gql`
	query GetRefundRequest($id: Float!) {
		refundRequest(id: $id) {
			id
			key
			dateCreate
			documentNumber
			documentDate
			statusId
			statusName
			reasonName
			contractorTitle
		}
	}
`;
