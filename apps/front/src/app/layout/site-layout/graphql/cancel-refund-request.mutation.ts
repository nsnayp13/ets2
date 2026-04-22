import { gql } from 'apollo-angular';

export const CANCEL_REFUND_REQUEST = gql`
	mutation CancelRefundRequest($refundRequestId: RefundRequestId!) {
		cancelRefundRequest(refundRequestId: $refundRequestId) {
			id
			uuid
			statusId
			deliverToWarehouse
			status {
				id
				name
			}
		}
	}
`;
