import { gql } from 'apollo-angular';

export const SEND_REFUND_CHAT_MESSAGE = gql`
	mutation SendRefundChatMessage($input: RefundRequestChatMessageSendInput!) {
		sendRefundRequestChatMessage(input: $input) {
			id
			refundRequestId
			text
			isClient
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
