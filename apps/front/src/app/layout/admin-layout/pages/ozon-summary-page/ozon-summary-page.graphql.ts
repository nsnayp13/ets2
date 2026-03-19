import { gql } from 'apollo-angular';

/** Сводка по бонусной программе Ozon. Фильтр клиентов: ozon.enabled = true (есть контакт с BonusPerson). */
export const CLIENTS_OZON_SUMMARY = gql`
	query ClientsOzonSummary($period: [DateTime!]) {
		clients(filter: { ozon: { enabled: true } }) {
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
			ozonSummary(filter: { period: $period }) {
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

export interface ClientOzonSummaryRow {
	id: number;
	companyId: number;
	company?: { id: number; name: string } | null;
	responsible?: { id: number; shortName: string } | null;
	department?: { id: number; title: string } | null;
	contractors?: Array<{
		id: number;
		statusDebt?: { id: number; name: string | null } | null;
	}> | null;
	ozonSummary?: {
		allAccrued: number;
		allSpent: number;
		accruedForPeriod: number;
		spentForPeriod: number;
		freeRemainder: number;
		pointsToBurn: number;
		freeRemainderAfterBurn: number;
	} | null;
}

export interface ClientsOzonSummaryQueryResult {
	clients: ClientOzonSummaryRow[];
}
