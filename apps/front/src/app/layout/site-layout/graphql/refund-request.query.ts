import { gql } from 'apollo-angular';

/** Запрос одной заявки на возврат по uuid. */
export const GET_REFUND_REQUEST = gql`
	query GetRefundRequest($uuid: String!) {
		refundRequest(uuid: $uuid) {
			id
			uuid
			dateCreate
			documentNumber
			documentDate
			contactFullName
			statusId
			status {
				id
				name
			}
			reason {
				id
				name
			}
			contractor {
				id
				title
			}
			products {
				id
				qty
				nameFromDocument
				priceFromDocument
				gtd
			}
		}
	}
`;
