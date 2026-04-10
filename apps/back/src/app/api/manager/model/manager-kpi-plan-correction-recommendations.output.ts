import { Field, Float, Int, ObjectType } from '@nestjs/graphql';
import { ManagerKpiPlanCorrectionMonthRowOutput } from './manager-kpi-plan-correction-month-row.output';

@ObjectType()
export class ManagerKpiPlanCorrectionRecommendationsOutput {
	@Field(() => Int, { description: 'Год отчёта' })
	year!: number;

	@Field(() => Int, {
		description:
			'Индекс текущего календарного месяца 0..11 на сервере (локальное время); месяцы [0, currentMonthIndex0) считаются зафиксированными для перераспределения. Для прошлого года — 12, для будущего — 0.',
	})
	currentMonthIndex0!: number;

	@Field(() => Float, {
		description:
			'Использованный годовой ориентир (сотрудник: после resolveEmployeeYearlyTarget; команда: план дивизиона)',
	})
	yearlyTargetUsed!: number;

	@Field(() => Int, { description: 'Сумма рабочих дней по производственному календарю РФ за год' })
	workDaysInYear!: number;

	@Field(() => [ManagerKpiPlanCorrectionMonthRowOutput])
	rows!: ManagerKpiPlanCorrectionMonthRowOutput[];
}
