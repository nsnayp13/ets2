import { gql } from 'apollo-angular';
import type {
	FileOutput,
	RefundRequestQualitySubtype,
	Scalars,
	UserOutput,
} from '@common/back-gql/graphql';

type RefundRequestId = Scalars['RefundRequestId']['output'];

/** Поля `responsible` в `AdminRefundRequests` — без дублирования полного `UserOutput`/`FileOutput`. */
export type AdminRefundRequestResponsible = Pick<UserOutput, 'id' | 'shortName'> & {
	photoFile?: Pick<FileOutput, 'id' | 'filepath'> | null;
};

export const ADMIN_REFUND_REQUESTS = gql`
	query AdminRefundRequests($filter: RefundRequestFilterInput) {
		refundRequests(filter: $filter) {
			id
			uuid
			dateCreate
			documentNumber
			documentDate
			contactFullName
			qty
			sumTotal
			brand {
				id
				code
				name
			}
			hasUnreadCustomerChat
			deliverToWarehouse
			status {
				id
				name
			}
			reason {
				id
				name
			}
			qualitySubtype
			contractor {
				id
				title
			}
			responsible {
				id
				shortName
				photoFile {
					id
					filepath
				}
			}
		}
	}
`;

export interface AdminRefundRequestRow {
	id: RefundRequestId;
	uuid?: string | null;
	dateCreate?: string | null;
	documentNumber?: string | null;
	documentDate?: string | null;
	contactFullName?: string | null;
	hasUnreadCustomerChat: boolean;
	/** Заполнено при согласовании: везти товар на склад или нет. */
	deliverToWarehouse?: boolean | null;
	qty: number;
	sumTotal: number;
	brand?: { id: number; code: string; name: string } | null;
	status?: { id: string; name: string } | null;
	reason?: { id: string; name: string } | null;
	qualitySubtype?: RefundRequestQualitySubtype | null;
	contractor?: { id: number; title?: string | null } | null;
	responsible?: AdminRefundRequestResponsible | null;
}

export interface AdminRefundRequestsQueryResult {
	refundRequests: AdminRefundRequestRow[];
}
