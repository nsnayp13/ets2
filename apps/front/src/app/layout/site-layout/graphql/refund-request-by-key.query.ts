import { gql } from 'apollo-angular';

/** Запрос заявки на возврат по key (uuid). Ссылки в интерфейсе ведут по key. */
export const GET_REFUND_REQUEST_BY_KEY = gql`
	query GetRefundRequestByKey($key: String!) {
		refundRequestByKey(key: $key) {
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
