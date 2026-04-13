/**
 * Структурные формы под снимок/агрегат KPI New — зеркало фрагментов `ManagerKpi*Output` из GraphQL
 * без импорта `apps/common` (иначе Nx: цикл service ↔ root через db-config).
 * Объекты с бэка/резолвера должны быть структурно совместимы.
 */

export type ManagerKpiMetricValuesLike = {
	__typename?: string;
	factAbcBreakdown?: string | null;
	factAmount: number;
	forecastFact?: number | null;
	forecastPercent?: number | null;
	normFactPercent?: number | null;
	normMet?: boolean | null;
	normPlanPercent: number;
	planAmount?: number | null;
};

export type ManagerKpiBaseLike = {
	__typename?: string;
	callsCurrentBaseFactCount: number;
	callsCurrentBasePlanCount: number;
	callsNewClientsFactCount: number;
	callsNewClientsPlanCount?: number | null;
	clientInfoFillFactCount: number;
	clientInfoFillPlanCount: number;
	conversionKbCategoryAFactAmount: number;
	conversionKbCategoryAPlanAmount: number;
	conversionKbCategoryBFactAmount: number;
	conversionKbCategoryBPlanAmount: number;
	crmTaskHandlingFactCount: number;
	crmTaskHandlingPlanCount: number;
	fourMonthsPurchaseFactCount: number;
	fourMonthsPurchasePlanCount: number;
	kpiClientsWithOrderCount: number;
	kpiClientsWithPlanCount: number;
	kpiClientsWithPotentialCount: number;
	managedClientCount: number;
	managedPortfolioClientsAbcBreakdown: string;
	managedPotentialSum: number;
	markupMonthlyFactAmount: number;
	markupMonthlyPlanAmount?: number | null;
	meetingsCurrentMonthAbcFactAbcBreakdown: string;
	meetingsCurrentMonthAbcFactCount: number;
	meetingsCurrentMonthAbcPlanCount: number;
	meetingsYearToDateFactAbcBreakdown: string;
	meetingsYearToDateFactCount: number;
	meetingsYearToDatePlanCount: number;
	portfolioClientsWithoutMeetingsAbcBreakdown: string;
	portfolioClientsWithoutMeetingsYearToDateCount: number;
	potentialSalesCorrespondenceFactAmount: number;
	potentialSalesCorrespondencePlanAmount: number;
	receivablesCurrentAmount: number;
	receivablesMonthStartAmount: number;
	salesCatchUpTodayPlanAmount: number;
	salesDailyPlanAmount: number;
	salesFactTodayAmount: number;
	salesForecastAmount: number;
	salesMonthlyFactAmount: number;
	salesMonthlyPlanAmount?: number | null;
	stmSalesForecastAmount: number;
	stmSalesMonthlyFactAmount: number;
	stmSalesMonthlyPlanAmount?: number | null;
	workingKbCategoryAFactCount: number;
	workingKbCategoryAPlanCount: number;
	workingKbCategoryBFactCount: number;
	workingKbCategoryBPlanCount: number;
};

export type ManagerKpiMetricsLike = {
	__typename?: string;
	callQuality: ManagerKpiMetricValuesLike;
	callsCurrentBase: ManagerKpiMetricValuesLike;
	callsNewClients: ManagerKpiMetricValuesLike;
	clientCardFill: ManagerKpiMetricValuesLike;
	conversionKbCategoryA: ManagerKpiMetricValuesLike;
	conversionKbCategoryB: ManagerKpiMetricValuesLike;
	crmTaskHandling: ManagerKpiMetricValuesLike;
	fourMonthPurchasing: ManagerKpiMetricValuesLike;
	markupMonthly: ManagerKpiMetricValuesLike;
	meetingsCurrentMonthAbc: ManagerKpiMetricValuesLike;
	meetingsYearToDate: ManagerKpiMetricValuesLike;
	portfolioClientsWithoutMeetings: ManagerKpiMetricValuesLike;
	potentialVsSales: ManagerKpiMetricValuesLike;
	receivablesVsSales: ManagerKpiMetricValuesLike;
	salesCatchUpVsPlanDay: ManagerKpiMetricValuesLike;
	salesDailyVsPlanDay: ManagerKpiMetricValuesLike;
	salesMonthly: ManagerKpiMetricValuesLike;
	salesNewClients: ManagerKpiMetricValuesLike;
	stmSalesMonthly: ManagerKpiMetricValuesLike;
	workingKbCategoryA: ManagerKpiMetricValuesLike;
	workingKbCategoryB: ManagerKpiMetricValuesLike;
};

/** Достаточно полей для агрегатора (как в drawer KPI New). */
export type ManagerSalesPlanSnapshotForAggregate = {
	kpiBase?: ManagerKpiBaseLike | null;
	kpiMetrics?: ManagerKpiMetricsLike | null;
};

/**
 * Совместимо с черновиком GraphQL `ManagerKpiAggregatedReportOutput` (kpiBase + kpiMetrics).
 */
export type ManagerKpiAggregatedReport = {
	__typename?: 'ManagerKpiAggregatedReportOutput';
	kpiBase: ManagerKpiBaseLike;
	kpiMetrics: ManagerKpiMetricsLike;
};
