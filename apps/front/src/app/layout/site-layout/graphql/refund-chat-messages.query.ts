import { gql } from 'apollo-angular';

export const GET_REFUND_CHAT_MESSAGES = gql`
	query GetRefundChatMessages($refundRequestId: Int!) {
		refundRequestChatMessages(refundRequestId: $refundRequestId) {
			id
			refundRequestId
			text
			userType
			userId
			isRead
			dateCreate
			fileIds
			files {
				id
				filename
				filepath
				mimeType
			}
		}
	}
`;
