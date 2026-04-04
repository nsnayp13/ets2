import { gql } from 'apollo-angular';

/**
 * KPI New — верхняя панель: только отчёт. Секция из строки отчёта (headUser, группировка без сортировки).
 */
export const KPI_NEW_PAGE_DATA = gql`
	query KpiNewPageData($filter: ManagerReportFilterInput) {
		managerSalesPlanSnapshots(filter: $filter) {
			userId
			kpiBase {
				salesMonthlyPlanAmount
				salesMonthlyFactAmount
				salesForecastAmount
				stmSalesMonthlyPlanAmount
				stmSalesMonthlyFactAmount
				stmSalesForecastAmount
			}
			manager {
				id
				shortName
				lastName
				name
				email
				photoFile {
					filepath
				}
				section {
					id
					title
					parentId
					headUser {
						id
						name
						lastName
						email
						photoFile {
							filepath
						}
					}
				}
			}
		}
	}
`;
