import { gql } from 'apollo-angular';
import { PriceListOutput, PriceListUploadOutput } from '../../../../../../common/back-gql/graphql';

export const GET_PRICELISTS_AUTOLOAD_PAGE = gql`
	query GetPricelistsAutoloadPage($filter: PriceListFilterInput) {
		pricelists(filter: $filter) {
			id
			name
			status
			currencyId
			deliveryDays
			coef
			updateDays
			autoLoadingEmail
			autoLoadingEnabled
			department {
				id
				title
			}
			type {
				id
				name
			}
			lastUpload {
				id
				dateCreate
				status
				errorMessage
				validRows
			}
			lastSuccessfulUpload: lastUpload(filter: { status: SUCCESS }) {
				id
				filename
				dateCreate
				validRows
			}
			uploadCompositeStatus
			uploadCompositeOverdueHint
		}
	}
`;

export type PricelistAutoloadPageRow = PriceListOutput & {
	lastSuccessfulUpload?: PriceListUploadOutput | null;
};

export type GetPricelistsAutoloadPageResult = {
	pricelists: PricelistAutoloadPageRow[];
};
