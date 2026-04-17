import { gql } from 'apollo-angular';

/** Поля строки KPI-метрики — как в `manager-sales-plan-snapshots.query.ts` (таблица drawer). */
const KPI_NEW_TR_METRIC_VALUES = gql`
	fragment KpiNewTrMetricValues on ManagerKpiMetricValuesOutput {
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

const KPI_NEW_TR_KPI_BASE = gql`
	fragment KpiNewTrKpiBase on ManagerKpiBaseOutput {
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
`;

const KPI_NEW_TR_KPI_METRICS = gql`
	${KPI_NEW_TR_METRIC_VALUES}
	fragment KpiNewTrKpiMetricsBlock on ManagerKpiMetricsOutput {
		salesMonthly {
			...KpiNewTrMetricValues
		}
		markupMonthly {
			...KpiNewTrMetricValues
		}
		receivablesVsSales {
			...KpiNewTrMetricValues
		}
		stmSalesMonthly {
			...KpiNewTrMetricValues
		}
		callsCurrentBase {
			...KpiNewTrMetricValues
		}
		callsNewClients {
			...KpiNewTrMetricValues
		}
		callQuality {
			...KpiNewTrMetricValues
		}
		meetingsYearToDate {
			...KpiNewTrMetricValues
		}
		meetingsCurrentMonthAbc {
			...KpiNewTrMetricValues
		}
		portfolioClientsWithoutMeetings {
			...KpiNewTrMetricValues
		}
		salesNewClients {
			...KpiNewTrMetricValues
		}
		workingKbCategoryA {
			...KpiNewTrMetricValues
		}
		conversionKbCategoryA {
			...KpiNewTrMetricValues
		}
		workingKbCategoryB {
			...KpiNewTrMetricValues
		}
		conversionKbCategoryB {
			...KpiNewTrMetricValues
		}
		fourMonthPurchasing {
			...KpiNewTrMetricValues
		}
		potentialVsSales {
			...KpiNewTrMetricValues
		}
		clientCardFill {
			...KpiNewTrMetricValues
		}
		crmTaskHandling {
			...KpiNewTrMetricValues
		}
		salesCatchUpVsPlanDay {
			...KpiNewTrMetricValues
		}
		salesDailyVsPlanDay {
			...KpiNewTrMetricValues
		}
	}
`;

const KPI_NEW_TR_MANAGER = gql`
	fragment KpiNewTrManager on UserOutput {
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
				shortName
				name
				lastName
				email
				photoFile {
					filepath
				}
			}
		}
	}
`;

const KPI_NEW_TR_YEARLY_SALES = gql`
	fragment KpiNewTrYearlySales on ManagerKpiYearlySalesPlanOutput {
		planAmount
		factAmount
		forecastAmount
		executionPercent
		forecastPercent
	}
`;

const KPI_NEW_TR_REPORT_WORK_DAYS = gql`
	fragment KpiNewTrReportWorkDays on ManagerKpiReportWorkDaysOutput {
		month {
			passed
			remaining
		}
		year {
			passed
			remaining
		}
	}
`;

const KPI_NEW_TR_AGGREGATED = gql`
	${KPI_NEW_TR_KPI_BASE}
	${KPI_NEW_TR_KPI_METRICS}
	fragment KpiNewTrAggregated on ManagerKpiAggregatedReportOutput {
		kpiBase {
			...KpiNewTrKpiBase
		}
		kpiMetrics {
			...KpiNewTrKpiMetricsBlock
		}
	}
`;

const KPI_NEW_TR_MONTHLY_POINT = gql`
	fragment KpiNewTrMonthlyPoint on ManagerKpiMonthlySalesPointOutput {
		month
		sum
	}
`;

/** KPI: id секций для показа сумм — полностью считает бэкенд (`managerKpiAllowedSectionIds`). */
export const KPI_ALLOWED_SECTION_IDS = gql`
	query KpiAllowedSectionIds {
		managerKpiAllowedSectionIds
	}
`;

/**
 * KPI New — отчёт: `company` (год / KPI месяца / помесячные продажи YTD), секции с тем же набором и `users`.
 */
export const KPI_NEW_TEAM_REPORT = gql`
	${KPI_NEW_TR_AGGREGATED}
	${KPI_NEW_TR_YEARLY_SALES}
	${KPI_NEW_TR_REPORT_WORK_DAYS}
	${KPI_NEW_TR_MANAGER}
	${KPI_NEW_TR_MONTHLY_POINT}
	query KpiNewTeamReport($filter: ManagerReportFilterInput) {
		managerKpiNewTeamReport(filter: $filter) {
			reportWorkDays {
				...KpiNewTrReportWorkDays
			}
			company {
				yearly {
					...KpiNewTrYearlySales
				}
				yearlyWirksam {
					...KpiNewTrYearlySales
				}
				currentMonth {
					...KpiNewTrAggregated
				}
				monthly {
					...KpiNewTrMonthlyPoint
				}
			}
			sections {
				sectionId
				sectionTitle
				headUser {
					id
					shortName
					name
					lastName
					email
					photoFile {
						filepath
					}
				}
				yearly {
					...KpiNewTrYearlySales
				}
				yearlyWirksam {
					...KpiNewTrYearlySales
				}
				currentMonth {
					...KpiNewTrAggregated
				}
				monthly {
					...KpiNewTrMonthlyPoint
				}
				users {
					user {
						...KpiNewTrManager
					}
					currentMonth {
						...KpiNewTrAggregated
					}
				}
			}
		}
	}
`;

/** Рекомендации по коррекции месячных планов (ленивая загрузка в drawer KPI New). */
export const KPI_PLAN_CORRECTION_RECOMMENDATIONS = gql`
	query KpiPlanCorrectionRecommendations(
		$filter: ManagerReportFilterInput
		$input: ManagerKpiPlanCorrectionRecommendationsInput!
	) {
		managerKpiPlanCorrectionRecommendations(filter: $filter, input: $input) {
			year
			currentMonthIndex0
			workDaysInYear
			yearlyTargetUsed
			rows {
				monthKey
				monthIndex0
				isFixed
				approvedMonthlyPlan
				factSales
				cumulativeGapVsTrajectory
				recommendedMonthlyPlan
				recommendedDailyPlan
				workDaysInMonth
				perUserRecommendedMonthlyPlan {
					userId
					amount
				}
			}
		}
	}
`;
