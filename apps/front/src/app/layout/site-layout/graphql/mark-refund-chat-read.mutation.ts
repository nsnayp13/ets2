import { gql } from 'apollo-angular';

export const MARK_REFUND_REQUEST_CHAT_AS_READ = gql`
	mutation MarkRefundRequestChatAsRead($input: RefundRequestChatReadInput!) {
		markRefundRequestChatAsRead(input: $input)
	}
`;
