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
			'Прогноз факта: для счётчиков — экстраполяция по рабочим дням текущего месяца (как денежные метрики); встречи YTD — экстраполяция на конец года по рабочим дням года. Звонки по текущей КБ, звонки новым клиентам и рабочая КБ A/B: forecastFact ≤ план (число клиентов). Встречи в текущем месяце A/B/C: forecastFact ≤ клиентов A+B+C. Продажи новым и «4 месяца»: без верхнего cap (прогноз % может быть >100%). Иначе null.',
	})
	forecastFact?: number | null;

	@Field(() => Float, {
		nullable: true,
		description:
			'forecastFact/plan×100, округление до 1 знака; для большинства строк plan совпадает с planAmount. Исключение: встречи YTD — знаменатель годовой план (12×5 встреч), не YTD-план. Звонки КБ, звонки новым клиентам и рабочая КБ: не выше 100% при ненулевом плане (числитель уже capped по плану). Встречи месяца A/B/C: к месячному плану строки. null при отсутствии плана или прогноза.',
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
