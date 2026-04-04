import { Field, InputType, Int } from '@nestjs/graphql';
import { IsArray, IsInt, IsOptional } from 'class-validator';

/**
 * Фильтр отчёта по менеджерам. Период всегда «текущий месяц» (см. Period.THIS_MONTH в резолвере).
 */
@InputType({
	description:
		'Опционально userIds: тот же UserRepository.filter с roleIds 34/35 + active + ids. Без filter — все активные с этими ролями.',
})
export class ManagerReportFilterInput {
	@Field(() => [Int], {
		nullable: true,
		description: 'Сузить список до этих id (вместе с фильтром по ролям 34/35 в UserRepository)',
	})
	@IsOptional()
	@IsArray()
	@IsInt({ each: true })
	userIds?: number[];
}
