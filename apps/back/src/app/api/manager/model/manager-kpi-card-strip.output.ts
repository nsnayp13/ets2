import { Field, Float, Int, ObjectType } from '@nestjs/graphql';

/** Данные для верхней KPI-полосы (без вычислений на фронте). */
@ObjectType({ description: 'Верхняя полоса KPI-карточки stat-monitor' })
export class ManagerKpiCardStripOutput {
	@Field(() => Int) clientsWithPotential!: number;
	@Field(() => Int) clientsWithPlan!: number;
	@Field(() => Int) clientsWithOrder!: number;
	@Field(() => Float) managedPotentialSum!: number;
	@Field(() => Float) salesMonthlyPlanAmount!: number;
	@Field(() => Float) salesMonthlyFactAmount!: number;
	@Field(() => Float) salesForecastAmount!: number;
	@Field(() => Float) stmSalesMonthlyPlanAmount!: number;
	@Field(() => Float) stmSalesMonthlyFactAmount!: number;
	@Field(() => Float) stmSalesForecastAmount!: number;
	@Field(() => Float) outstandingReceivablesCurrentAmount!: number;

	@Field(() => Int, { description: '% выполнения месячного плана продаж' })
	monthPlanCompletionPercent!: number;

	@Field(() => Int, { description: '% выполнения месячного плана продаж СТМ (Вирксам)' })
	stmMonthPlanCompletionPercent!: number;

	@Field(() => Int, { description: '% наценки к объёму продаж за месяц' })
	marginToSalesPercent!: number;

	@Field(() => Int, { description: 'Позиция стрелки ПДЗ на шкале (legacy-формула)' })
	pdzArrowPercent!: number;

	@Field(() => Float, { description: 'Доля зелёного сегмента: факт/прогноз × 100' })
	barFactShareOfForecastPercent!: number;

	@Field(() => Float, { description: 'Доля оранжевого сегмента: 100 − зелёный' })
	barForecastRemainderPercent!: number;

	@Field(() => Float, { description: 'Ширина всей полосы: прогноз/план × 100' })
	barForecastShareOfPlanPercent!: number;

	@Field(() => Float, { description: 'СТМ: доля зелёного сегмента: факт/прогноз × 100' })
	stmBarFactShareOfForecastPercent!: number;

	@Field(() => Float, { description: 'СТМ: доля оранжевого сегмента: 100 − зелёный' })
	stmBarForecastRemainderPercent!: number;

	@Field(() => Float, { description: 'СТМ: ширина всей полосы: прогноз/план × 100' })
	stmBarForecastShareOfPlanPercent!: number;

	@Field(() => Int, { description: 'Поворот стрелки на шкале, градусы' })
	gaugeNeedleDegrees!: number;

	@Field(() => Int, { description: 'СТМ: поворот стрелки на шкале, градусы' })
	stmGaugeNeedleDegrees!: number;

	@Field(() => Int, { description: 'Факт за сегодня / дневной план × 100' })
	salesDailyPlanCompletionPercent!: number;

	@Field(() => Int, { description: 'min(100, salesDailyPlanCompletionPercent) для полосы' })
	salesDailyPlanBarWidthPercent!: number;
}
