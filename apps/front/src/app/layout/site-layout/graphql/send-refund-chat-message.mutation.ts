import { gql } from 'apollo-angular';

export const SEND_REFUND_CHAT_MESSAGE = gql`
	mutation SendRefundChatMessage($input: SendRefundRequestChatMessageInput!) {
		sendRefundRequestChatMessage(input: $input) {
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
