import { gql } from 'apollo-angular';

const KPI_NEW_TILE_METRIC = gql`
	fragment KpiNewTileMetricValues on ManagerKpiMetricValuesOutput {
		planAmount
		factAmount
		normPlanPercent
		normFactPercent
		normMet
	}
`;

/**
 * KPI New — верхняя панель: только отчёт. Секция из строки отчёта (headUser, группировка без сортировки).
 */
export const KPI_NEW_PAGE_DATA = gql`
	${KPI_NEW_TILE_METRIC}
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
				receivablesCurrentAmount
				markupMonthlyFactAmount
			}
			kpiMetrics {
				markupMonthly {
					...KpiNewTileMetricValues
				}
				stmSalesMonthly {
					...KpiNewTileMetricValues
				}
				potentialVsSales {
					...KpiNewTileMetricValues
				}
				fourMonthPurchasing {
					...KpiNewTileMetricValues
				}
				callsCurrentBase {
					...KpiNewTileMetricValues
				}
				meetingsYearToDate {
					...KpiNewTileMetricValues
				}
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
