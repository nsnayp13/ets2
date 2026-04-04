import { Field, Float, ObjectType } from '@nestjs/graphql';

/** Один KPI-показатель: план/факт в абсолютных единицах + нормы в %. */
@ObjectType({ description: 'План, факт и нормы по одному показателю KPI-таблицы' })
export class ManagerKpiMetricValuesOutput {
	@Field(() => Float, { nullable: true, description: 'План (руб. или шт.; null если нет)' })
	planAmount?: number | null;

	@Field(() => Float, { description: 'Факт' })
	factAmount!: number;

	@Field(() => Float, { description: 'норма/план — пороговый %' })
	normPlanPercent!: number;

	@Field(() => Float, {
		nullable: true,
		description: 'норма/факт — расчётный % (null если база для расчёта не задана)',
	})
	normFactPercent?: number | null;

	@Field(() => String, { nullable: true, description: 'Доп. разбивка ABC в строку, если есть' })
	factAbcBreakdown?: string | null;

	@Field(() => Boolean, {
		nullable: true,
		description: 'Выполнение нормы (null если норма/факт не считается)',
	})
	normMet?: boolean | null;
}
