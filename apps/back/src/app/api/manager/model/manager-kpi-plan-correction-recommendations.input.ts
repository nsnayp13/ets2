import { Field, InputType, Int } from '@nestjs/graphql';
import { IsEnum, IsInt, IsOptional, Min } from 'class-validator';
import { KpiPlanCorrectionMode } from './kpi-plan-correction-mode.enum';

@InputType({
	description:
		'Параметры запроса рекомендаций по коррекции месячных планов. EMPLOYEE: обязательны userId и sectionId (годовой план дивизиона и доля в команде). TEAM: обязателен sectionId.',
})
export class ManagerKpiPlanCorrectionRecommendationsInput {
	@Field(() => Int, { description: 'Календарный год отчёта; допустимы год ±1 от текущего на сервере (локальный TZ).' })
	@IsInt()
	@Min(2000)
	year!: number;

	@Field(() => KpiPlanCorrectionMode)
	@IsEnum(KpiPlanCorrectionMode)
	mode!: KpiPlanCorrectionMode;

	@Field(() => Int, {
		nullable: true,
		description: 'Обязателен при mode=EMPLOYEE',
	})
	@IsOptional()
	@IsInt()
	userId?: number;

	@Field(() => Int, {
		nullable: true,
		description: 'Обязателен при mode=TEAM; при EMPLOYEE — секция для годового плана и суммы fixed команды',
	})
	@IsOptional()
	@IsInt()
	sectionId?: number;
}
