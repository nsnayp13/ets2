import { gql } from 'apollo-angular';

export const GET_REFUND_CHAT_MESSAGES = gql`
	query GetRefundChatMessages($refundRequestId: RefundRequestId!) {
		refundRequestChatMessages(refundRequestId: $refundRequestId) {
			id
			refundRequestId
			text
			isClient
			userType
			userId
			isRead
			dateCreate
			fileIds
			attachments {
				id
			}
			files {
				id
				filename
				filepath
				mimeType
			}
		}
	}
`;
