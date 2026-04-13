import { Field, Float, Int, ObjectType } from '@nestjs/graphql';

/**
 * Сырые показатели снимка (без норм и процентов выполнения).
 * На их основе считаются kpiMetrics и kpiCardStrip; в GraphQL на корне снимка дублей нет.
 */
@ObjectType({
	description:
		'Базовые показатели снимка менеджера: агрегаты в рублях и штуках, из которых строятся KPI-метрики',
})
export class ManagerKpiBaseOutput {
	@Field(() => Float, { nullable: true }) salesMonthlyPlanAmount?: number | null;
	@Field(() => Float) salesMonthlyFactAmount!: number;
	@Field(() => Float) salesFactTodayAmount!: number;
	@Field(() => Float) salesForecastAmount!: number;
	@Field(() => Float) salesDailyPlanAmount!: number;
	@Field(() => Float) salesCatchUpTodayPlanAmount!: number;

	@Field(() => Float, { nullable: true }) markupMonthlyPlanAmount?: number | null;
	@Field(() => Float) markupMonthlyFactAmount!: number;

	@Field(() => Float, { nullable: true }) stmSalesMonthlyPlanAmount?: number | null;
	@Field(() => Float) stmSalesMonthlyFactAmount!: number;
	@Field(() => Float) stmSalesForecastAmount!: number;

	@Field(() => Float) receivablesCurrentAmount!: number;
	@Field(() => Float) receivablesMonthStartAmount!: number;

	@Field(() => Int) managedClientCount!: number;
	@Field(() => Float) managedPotentialSum!: number;
	@Field(() => Int) kpiClientsWithPotentialCount!: number;
	@Field(() => Int) kpiClientsWithPlanCount!: number;
	@Field(() => Int) kpiClientsWithOrderCount!: number;
	@Field(() => String) managedPortfolioClientsAbcBreakdown!: string;

	@Field(() => Int) meetingsYearToDatePlanCount!: number;
	@Field(() => Int) meetingsYearToDateFactCount!: number;
	@Field(() => String) meetingsYearToDateFactAbcBreakdown!: string;

	@Field(() => Int) meetingsCurrentMonthAbcPlanCount!: number;
	@Field(() => Int) meetingsCurrentMonthAbcFactCount!: number;
	@Field(() => String) meetingsCurrentMonthAbcFactAbcBreakdown!: string;

	@Field(() => Int) portfolioClientsWithoutMeetingsYearToDateCount!: number;
	@Field(() => String) portfolioClientsWithoutMeetingsAbcBreakdown!: string;

	@Field(() => Int) callsCurrentBasePlanCount!: number;
	@Field(() => Int) callsCurrentBaseFactCount!: number;

	/** План «звонки новым клиентам» (шт./мес. от месячного плана продаж, ₽); null если плана продаж нет. */
	@Field(() => Int, { nullable: true }) callsNewClientsPlanCount?: number | null;
	/** Факт: клиенты, созданные в месяце, с звонком менеджера >30 с в этом месяце (см. CallService). */
	@Field(() => Int) callsNewClientsFactCount!: number;

	@Field(() => Float) conversionKbCategoryAPlanAmount!: number;
	@Field(() => Float) conversionKbCategoryAFactAmount!: number;
	@Field(() => Float) conversionKbCategoryBPlanAmount!: number;
	@Field(() => Float) conversionKbCategoryBFactAmount!: number;

	@Field(() => Int) workingKbCategoryAPlanCount!: number;
	@Field(() => Int) workingKbCategoryAFactCount!: number;
	@Field(() => Int) workingKbCategoryBPlanCount!: number;
	@Field(() => Int) workingKbCategoryBFactCount!: number;

	@Field(() => Int) fourMonthsPurchasePlanCount!: number;
	@Field(() => Int) fourMonthsPurchaseFactCount!: number;

	@Field(() => Float) potentialSalesCorrespondencePlanAmount!: number;
	@Field(() => Float) potentialSalesCorrespondenceFactAmount!: number;

	@Field(() => Int) clientInfoFillPlanCount!: number;
	@Field(() => Int) clientInfoFillFactCount!: number;

	@Field(() => Int) crmTaskHandlingPlanCount!: number;
	@Field(() => Int) crmTaskHandlingFactCount!: number;
}
