import { gql } from 'apollo-angular';

/**
 * Запрос списка возвратов текущего аккаунта (refundRequestsAccountCtx).
 */
export const GET_REFUND_REQUESTS_ACCOUNT_CTX = gql`
	query GetRefundRequestsAccountCtx {
		refundRequestsAccountCtx {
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
