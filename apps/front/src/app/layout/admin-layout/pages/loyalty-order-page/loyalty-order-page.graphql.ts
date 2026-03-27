import { gql } from 'apollo-angular';

export const LOYALTY_REPORT_ORDER_STAT = gql`
	query LoyaltyReportOrderStat($period: [String!]) {
		loyaltyReportOrderStat(period: $period) {
			id
			price
			currentPrice
			qty
			type
			companyId
			responsibleId
			departmentId
			orderId
			orderDateCreate
			orderSumWirksam
			basketProgramMinSum
			loyaltyProductParamId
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
			loyaltyProductParam {
				id
				name
				param
			}
		}
	}
`;

/** Строка ответа: корневые поля + разрешённые company, responsible, department, loyaltyProductParam. */
export interface LoyaltyOrderStatRow {
	id: number;
	price: number;
	currentPrice: number;
	qty: number;
	type: number;
	companyId: number | null;
	responsibleId: number | null;
	departmentId: number | null;
	orderId: number;
	orderDateCreate: string;
	orderSumWirksam: number;
	basketProgramMinSum: number | null;
	loyaltyProductParamId: string;
	company?: { id?: number; name?: string } | null;
	responsible?: { id?: number; shortName?: string } | null;
	department?: { id?: number; title?: string } | null;
	loyaltyProductParam?: { id: string; name: string; param?: string } | null;
}

export interface LoyaltyReportOrderStatQueryResult {
	loyaltyReportOrderStat: LoyaltyOrderStatRow[];
}
