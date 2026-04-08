import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType({ description: 'Пара «прошло / осталось» по рабочим дням (производственный календарь)' })
export class ManagerKpiWorkDaysCountOutput {
	@Field(() => Int)
	passed!: number;

	@Field(() => Int)
	remaining!: number;
}
