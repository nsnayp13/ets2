import { Field, Int, InputType } from '@nestjs/graphql';
import { IsInt } from 'class-validator';

/**
 * Вложенный Input для создания OzonDepartment при создании Ozon
 * Не содержит bonusPersonId, так как он будет известен из родительского объекта
 */
@InputType()
export class OzonDepartmentCreateNestedInput {
	@Field(() => Int)
	@IsInt()
	departmentId!: number;
}
