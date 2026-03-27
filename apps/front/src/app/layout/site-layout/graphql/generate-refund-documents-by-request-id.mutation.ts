import { gql } from 'apollo-angular';

/**
 * Мутация генерации документов по сохранённой заявке (для страницы заявки).
 * Возвращает downloadUrl для скачивания архива.
 */
export const GENERATE_REFUND_DOCUMENTS_BY_REQUEST_ID = gql`
	mutation GenerateRefundDocumentsByRequestId($refundRequestId: RefundRequestId!) {
		generateRefundDocumentsByRequestId(refundRequestId: $refundRequestId) {
			downloadUrl
		}
	}
`;
