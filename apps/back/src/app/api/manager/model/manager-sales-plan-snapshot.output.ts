import { Field, Int, ObjectType } from '@nestjs/graphql';
import { ManagerKpiBaseOutput } from './manager-kpi-base.output';
import { ManagerKpiCardStripOutput } from './manager-kpi-card-strip.output';
import { ManagerKpiMetricsOutput } from './manager-kpi-metrics.output';

/**
 * Публичный GraphQL-тип: userId + kpiBase + kpiMetrics + kpiCardStrip (+ manager).
 * Плоские поля ниже заполняются в резолвере и не экспонируются в схеме — дубля в ответе нет.
 */
@ObjectType({
	description:
		'Снимок менеджера: базовые показатели (kpiBase), строки KPI-таблицы (kpiMetrics), готовая верхняя полоса (kpiCardStrip)',
})
export class ManagerSalesPlanSnapshotOutput {
	@Field(() => Int, { description: 'ID пользователя-менеджера (строка отчёта)' })
	userId!: number;

	// --- внутренний объект расчёта (не в GraphQL) ---
	salesPlanAmount?: number | null;
	salesFactAmount!: number;
	salesFactTodayAmount!: number;
	salesForecastAmount!: number;
	salesDailyPlanAmount!: number;
	salesCatchUpTodayPlanAmount!: number;
	outstandingReceivablesMonthStartAmount!: number;
	outstandingReceivablesCurrentAmount!: number;
	markupPlanAmount?: number | null;
	markupFactAmount!: number;
	markupForecastAmount!: number;
	wirksamSalesPlanAmount?: number | null;
	wirksamSalesFactAmount!: number;
	wirksamSalesForecastAmount!: number;
	managedClientCount!: number;
	kpiClientsWithPotentialCount!: number;
	kpiClientsWithPlanCount!: number;
	kpiClientsWithOrderCount!: number;
	managedPortfolioClientsAbcBreakdown!: string;
	managedPotentialSum!: number;
	workingKbCategoryAPlanCount!: number;
	workingKbCategoryAFactCount!: number;
	workingKbCategoryBPlanCount!: number;
	workingKbCategoryBFactCount!: number;
	conversionKbCategoryAPlanAmount!: number;
	conversionKbCategoryAFactAmount!: number;
	conversionKbCategoryAForecastAmount!: number;
	conversionKbCategoryBPlanAmount!: number;
	conversionKbCategoryBFactAmount!: number;
	conversionKbCategoryBForecastAmount!: number;
	fourMonthsPurchasePlanCount!: number;
	fourMonthsPurchaseFactCount!: number;
	potentialSalesCorrespondencePlanAmount!: number;
	potentialSalesCorrespondenceFactAmount!: number;
	clientInfoFillPlanCount!: number;
	callsCurrentBasePlanCount!: number;
	callsCurrentBaseFactCount!: number;
	/**
	 * Факт «звонки новым клиентам»: число клиентов портфеля, созданных в отчётном месяце,
	 * с хотя бы одним звонком менеджера в этом месяце, duration > 30 с, дата по dc/date_create.
	 */
	callsNewClientsFactCount!: number;
	/** Факт «продажи новым клиентам»: купили в текущем месяце, не покупали 4 пред. календарных месяца. */
	salesNewClientsFactCount!: number;
	clientInfoFillFactCount!: number;
	crmTaskHandlingPlanCount!: number;
	crmTaskHandlingFactCount!: number;
	meetingsCurrentMonthAbcPlanCount!: number;
	meetingsCurrentMonthAbcFactCount!: number;
	meetingsCurrentMonthAbcFactAbcBreakdown!: string;
	meetingsYtdCumulativePlanCount!: number;
	meetingsYtdPortfolioFactCount!: number;
	meetingsYtdPortfolioFactAbcBreakdown!: string;
	meetingsYtdPortfolioClientsWithoutMeetingsCount!: number;
	meetingsYtdPortfolioClientsWithoutMeetingsAbcBreakdown!: string;

	@Field(() => ManagerKpiBaseOutput, {
		description: 'Сырые показатели, на основе которых считаются метрики и полоса',
	})
	kpiBase!: ManagerKpiBaseOutput;

	@Field(() => ManagerKpiMetricsOutput, {
		description: 'Строки KPI-таблицы: план, факт, норма/план, норма/факт, normMet',
	})
	kpiMetrics!: ManagerKpiMetricsOutput;

	@Field(() => ManagerKpiCardStripOutput, {
		description:
			'Производные от kpiBase для верхней полосы карточки (проценты, углы, сегменты) — без дубля всех полей снимка',
	})
	kpiCardStrip!: ManagerKpiCardStripOutput;
}
