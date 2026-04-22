import { gql } from 'apollo-angular';

export const CHANGE_REFUND_REQUEST_STATUS = gql`
	mutation ChangeRefundRequestStatus(
		$refundRequestId: RefundRequestId!
		$statusId: Int!
		$deliverToWarehouse: Boolean
	) {
		changeRefundRequestStatus(
			refundRequestId: $refundRequestId
			statusId: $statusId
			deliverToWarehouse: $deliverToWarehouse
		) {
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
