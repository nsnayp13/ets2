import { gql } from 'apollo-angular';

/**
 * Мутация создания заявки на возврат.
 * После загрузки файлов через POST /refund/attachments/upload передайте returnLetterFileId и otherAttachmentIds.
 */
export const CREATE_REFUND_REQUEST = gql`
	mutation CreateRefundRequest($input: RefundRequestCreateInput!) {
		createRefundRequest(input: $input) {
			id
			uuid
			documentNumber
		}
	}
`;
