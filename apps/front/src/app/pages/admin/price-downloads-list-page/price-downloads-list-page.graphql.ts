import { gql } from 'apollo-angular';
import { PriceListUploadOutput } from '../../../../../../common/back-gql/graphql';

/** Загрузки прайс-листов. Фильтр priceListId — опционально (для вложенного вида). Период не используется. */
export const GET_PRICE_LIST_UPLOADS = gql`
	query GetPriceListUploads($filter: PriceListUploadFilterInput) {
		priceListUploads(filter: $filter) {
			id
			dateCreate
			dateUpdate
			filename
			filepath
			errorMessage
			status
			originalRowNumber
			validRows
			fromAddress
			jobId
			chatgptAttempts
			priceList {
				id
				name
			}
			user {
				id
				name
				lastName
			}
		}
	}
`;

export interface GetPriceListUploadsResult {
	priceListUploads: PriceListUploadOutput[];
}
