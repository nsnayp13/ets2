import { gql } from 'apollo-angular';

export const GET_REFUND_REQUESTS = gql`
	query GetRefundRequests($filter: RefundRequestFilterInput) {
		refundRequests(filter: $filter) {
			id
			uuid
			isDraft
			dateCreate
			documentNumber
			documentDate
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
		}
	}
`;
