import { gql } from 'apollo-angular';

export const GET_REFUND_REQUEST_STATUSES = gql`
	query GetRefundRequestStatuses {
		refundRequestStatuses {
			id
			name
		}
	}
`;
