import { gql } from 'apollo-angular';

export const CHANGE_REFUND_REQUEST_STATUS = gql`
	mutation ChangeRefundRequestStatus($refundRequestId: RefundRequestId!, $statusId: Int!) {
		changeRefundRequestStatus(refundRequestId: $refundRequestId, statusId: $statusId) {
			id
			uuid
			statusId
			status {
				id
				name
			}
		}
	}
`;
