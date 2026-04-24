import { gql } from 'apollo-angular';

/** Запрос одной заявки на возврат по uuid (режим клиента). */
export const GET_REFUND_REQUEST_CLIENT = gql`
	query GetRefundRequest($uuid: String!) {
		refundRequest(uuid: $uuid) {
			id
			uuid
			isDraft
			dateCreate
			documentNumber
			documentDate
			contactFullName
			statusId
			deliverToWarehouse
			status {
				id
				name
			}
			reason {
				id
				name
			}
			qualitySubtype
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

/** Запрос одной заявки на возврат по uuid (режим менеджера). */
export const GET_REFUND_REQUEST_MANAGER = gql`
	query GetRefundRequestManager($uuid: String!) {
		refundRequest(uuid: $uuid) {
			id
			uuid
			isDraft
			dateCreate
			documentNumber
			documentDate
			contactFullName
			statusId
			deliverToWarehouse
			status {
				id
				name
			}
			reason {
				id
				name
			}
			qualitySubtype
			contractor {
				id
				title
			}
			realizationOnecId
			realizationAuthor {
				id
				fullName
				shortName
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
