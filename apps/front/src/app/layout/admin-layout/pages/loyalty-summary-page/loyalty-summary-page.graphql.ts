import { gql } from 'apollo-angular';

/** Период — два ISO-даты в запросе (передаются в переменной period). */
export const CLIENTS_LOYALTY_SUMMARY = gql`
	query ClientsLoyaltySummary($period: [DateTime!]) {
		clients(filter: { loyalty: { enabled: true } }) {
			id
			companyId
			company {
				id
				name
			}
			responsible {
				id
				shortName
			}
			department {
				id
				title
			}
			contractors {
				id
				statusDebt {
					id
					name
				}
			}
			loyaltySummary(filter: { period: $period }) {
				allAccrued
				allSpent
				accruedForPeriod
				spentForPeriod
				freeRemainder
				pointsToBurn
				freeRemainderAfterBurn
			}
		}
	}
`;

export interface ClientLoyaltySummaryRow {
	id: number;
	companyId: number;
	company?: { id: number; name: string } | null;
	responsible?: { id: number; shortName: string } | null;
	department?: { id: number; title: string } | null;
	contractors?: Array<{
		id: number;
		statusDebt?: { id: number; name: string | null } | null;
	}> | null;
	loyaltySummary?: {
		allAccrued: number;
		allSpent: number;
		accruedForPeriod: number;
		spentForPeriod: number;
		freeRemainder: number;
		pointsToBurn: number;
		freeRemainderAfterBurn: number;
	} | null;
}

export interface ClientsLoyaltySummaryQueryResult {
	clients: ClientLoyaltySummaryRow[];
}
