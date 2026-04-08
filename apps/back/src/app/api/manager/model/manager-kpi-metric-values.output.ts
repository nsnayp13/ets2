import { Field, Float, ObjectType } from '@nestjs/graphql';

/** Один KPI-показатель: план/факт в абсолютных единицах + нормы в %. */
@ObjectType({ description: 'План, факт и нормы по одному показателю KPI-таблицы' })
export class ManagerKpiMetricValuesOutput {
	@Field(() => Float, { nullable: true, description: 'План (руб. или шт.; null если нет)' })
	planAmount?: number | null;

	@Field(() => Float, { description: 'Факт' })
	factAmount!: number;

	@Field(() => Float, {
		nullable: true,
		description:
			'Прогноз факта на конец периода отчета; считается только для whitelist KPI, иначе null',
	})
	forecastFact?: number | null;

	@Field(() => Float, {
		nullable: true,
		description:
			'Процент прогноза к плану (forecastFact/planAmount×100), округление до 1 знака; null при некорректных данных',
	})
	forecastPercent?: number | null;

	@Field(() => Float, { description: 'норма/план — пороговый %' })
	normPlanPercent!: number;

	@Field(() => Float, {
		nullable: true,
		description:
			'норма/факт — обычно round(факт/план×100) к колонке «План»; ПДЗ — норма/план = целевые 5% от плана продаж, норма/факт = ПДЗ/денежный план×100; «без встреч YTD» — доля клиентов со встречей (охват), %.',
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
