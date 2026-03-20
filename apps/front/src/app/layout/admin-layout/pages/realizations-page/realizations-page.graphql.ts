import { gql } from 'apollo-angular';

export const GET_REALIZATIONS = gql`
	query GetRealizations($filter: RealizationFilterInput) {
		realizations(filter: $filter) {
			id
			period
			debit
			cost
			isPaid
			docName
			datePayment
			departmentId
			authorId
			contractorId
			clientId
			author {
				id
				shortName
			}
			department {
				id
				title
			}
			client {
				id
				company {
					name
				}
			}
			contractor {
				id
				title
			}
		}
	}
`;

export interface GetRealizationsQueryVariables {
	filter?: {
		period?: [string, string];
		periodType?: string;
		clientIds?: number[];
	};
}

export interface RealizationRow {
	id: number;
	period: string;
	debit: number;
	cost: number | null;
	isPaid: boolean;
	docName: string | null;
	datePayment: string | null;
	departmentId: number | null;
	authorId: number | null;
	contractorId: number | null;
	clientId: number | null;
	authorName: string | null;
	departmentTitle: string | null;
	clientCompanyName: string | null;
	contractorTitle: string | null;
}

export interface GetRealizationsQueryResult {
	realizations: Array<{
		id: number;
		period: string;
		debit: number;
		cost?: number | null;
		isPaid: boolean;
		docName?: string | null;
		datePayment?: string | null;
		departmentId?: number | null;
		authorId?: number | null;
		contractorId?: number | null;
		clientId?: number | null;
		author?: { id: number; shortName?: string | null } | null;
		department?: { id: number; title?: string | null } | null;
		client?: { id: number; company?: { name?: string | null } | null } | null;
		contractor?: { id: number | null; title?: string | null } | null;
	}>;
}

export function mapRealizationToRow(r: GetRealizationsQueryResult['realizations'][0]): RealizationRow {
	return {
		id: r.id,
		period: r.period,
		debit: r.debit,
		cost: r.cost ?? null,
		isPaid: r.isPaid,
		docName: r.docName ?? null,
		datePayment: r.datePayment ?? null,
		departmentId: r.departmentId ?? null,
		authorId: r.authorId ?? null,
		contractorId: r.contractorId ?? null,
		clientId: r.clientId ?? null,
		authorName: r.author?.shortName ?? null,
		departmentTitle: r.department?.title ?? null,
		clientCompanyName: r.client?.company?.name ?? null,
		contractorTitle: r.contractor?.title ?? null,
	};
}
