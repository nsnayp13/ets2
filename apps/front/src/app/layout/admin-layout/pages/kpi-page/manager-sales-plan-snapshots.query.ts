import { gql } from 'apollo-angular';

const KPI_METRIC_FIELDS = gql`
	fragment KpiMetricValues on ManagerKpiMetricValuesOutput {
		planAmount
		factAmount
		forecastFact
		forecastPercent
		normPlanPercent
		normFactPercent
		factAbcBreakdown
		normMet
	}
`;

/** Снимок: userId + kpiBase + kpiMetrics + kpiCardStrip + manager (без плоских дублей на корне). */
export const MANAGER_SALES_PLAN_SNAPSHOTS = gql`
	${KPI_METRIC_FIELDS}
	query ManagerSalesPlanSnapshots($filter: ManagerReportFilterInput) {
		managerSalesPlanSnapshots(filter: $filter) {
			userId
			kpiBase {
				salesMonthlyPlanAmount
				salesMonthlyFactAmount
				salesFactTodayAmount
				salesForecastAmount
				salesDailyPlanAmount
				salesCatchUpTodayPlanAmount
				markupMonthlyPlanAmount
				markupMonthlyFactAmount
				stmSalesMonthlyPlanAmount
				stmSalesMonthlyFactAmount
				stmSalesForecastAmount
				receivablesCurrentAmount
				receivablesMonthStartAmount
				managedClientCount
				managedPotentialSum
				kpiClientsWithPotentialCount
				kpiClientsWithPlanCount
				kpiClientsWithOrderCount
				managedPortfolioClientsAbcBreakdown
				meetingsYearToDatePlanCount
				meetingsYearToDateFactCount
				meetingsYearToDateFactAbcBreakdown
				meetingsCurrentMonthAbcPlanCount
				meetingsCurrentMonthAbcFactCount
				meetingsCurrentMonthAbcFactAbcBreakdown
				portfolioClientsWithoutMeetingsYearToDateCount
				portfolioClientsWithoutMeetingsAbcBreakdown
				callsCurrentBasePlanCount
				callsCurrentBaseFactCount
				callsNewClientsPlanCount
				callsNewClientsFactCount
				conversionKbCategoryAPlanAmount
				conversionKbCategoryAFactAmount
				conversionKbCategoryBPlanAmount
				conversionKbCategoryBFactAmount
				workingKbCategoryAPlanCount
				workingKbCategoryAFactCount
				workingKbCategoryBPlanCount
				workingKbCategoryBFactCount
				fourMonthsPurchasePlanCount
				fourMonthsPurchaseFactCount
				potentialSalesCorrespondencePlanAmount
				potentialSalesCorrespondenceFactAmount
				clientInfoFillPlanCount
				clientInfoFillFactCount
				crmTaskHandlingPlanCount
				crmTaskHandlingFactCount
			}
			kpiMetrics {
				salesMonthly {
					...KpiMetricValues
				}
				markupMonthly {
					...KpiMetricValues
				}
				receivablesVsSales {
					...KpiMetricValues
				}
				stmSalesMonthly {
					...KpiMetricValues
				}
				callsCurrentBase {
					...KpiMetricValues
				}
				callsNewClients {
					...KpiMetricValues
				}
				callQuality {
					...KpiMetricValues
				}
				meetingsYearToDate {
					...KpiMetricValues
				}
				meetingsCurrentMonthAbc {
					...KpiMetricValues
				}
				portfolioClientsWithoutMeetings {
					...KpiMetricValues
				}
				salesNewClients {
					...KpiMetricValues
				}
				workingKbCategoryA {
					...KpiMetricValues
				}
				conversionKbCategoryA {
					...KpiMetricValues
				}
				workingKbCategoryB {
					...KpiMetricValues
				}
				conversionKbCategoryB {
					...KpiMetricValues
				}
				fourMonthPurchasing {
					...KpiMetricValues
				}
				potentialVsSales {
					...KpiMetricValues
				}
				clientCardFill {
					...KpiMetricValues
				}
				crmTaskHandling {
					...KpiMetricValues
				}
				salesCatchUpVsPlanDay {
					...KpiMetricValues
				}
				salesDailyVsPlanDay {
					...KpiMetricValues
				}
			}
			kpiCardStrip {
				clientsWithPotential
				clientsWithPlan
				clientsWithOrder
				managedPotentialSum
				salesMonthlyPlanAmount
				salesMonthlyFactAmount
				salesForecastAmount
				stmSalesMonthlyPlanAmount
				stmSalesMonthlyFactAmount
				stmSalesForecastAmount
				stmMonthPlanCompletionPercent
				stmBarFactShareOfForecastPercent
				stmBarForecastRemainderPercent
				stmBarForecastShareOfPlanPercent
				stmGaugeNeedleDegrees
				outstandingReceivablesCurrentAmount
				monthPlanCompletionPercent
				marginToSalesPercent
				pdzArrowPercent
				barFactShareOfForecastPercent
				barForecastRemainderPercent
				barForecastShareOfPlanPercent
				gaugeNeedleDegrees
				salesDailyPlanCompletionPercent
				salesDailyPlanBarWidthPercent
			}
			manager {
				id
				fullName
				lastName
				section {
					id
					title
				}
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
`;
