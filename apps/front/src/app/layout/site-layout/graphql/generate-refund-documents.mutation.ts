import { gql } from 'apollo-angular';

/**
 * Мутация генерации документов по данным формы возврата.
 * Возвращает downloadUrl для скачивания архива (GET).
 * После кодогенерации типы можно импортировать из @common/back-gql/graphql.
 */
export const GENERATE_REFUND_DOCUMENTS = gql`
	mutation GenerateRefundDocuments($input: RefundRequestGenerateDocumentInput!) {
		generateRefundDocuments(input: $input) {
			downloadUrl
		}
	}
`;
