import { gql } from 'apollo-angular';

export const SUBMIT_REFUND_REQUEST = gql`
	mutation SubmitRefundRequest($input: RefundRequestSubmitInput!) {
		submitRefundRequest(input: $input) {
			id
			uuid
			statusId
			isDraft
			deliverToWarehouse
			status {
				id
				name
			}
		}
	}
`;
