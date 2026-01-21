import { Field, Int, Float, InputType } from '@nestjs/graphql';
import { IsInt, IsNumber } from 'class-validator';

/**
 * Вложенный Input для создания OzonBrandRate при создании Ozon
 * Не содержит bonusPersonId, так как он будет известен из родительского объекта
 */
@InputType()
export class OzonBrandRateCreateNestedInput {
	@Field(() => Int)
	@IsInt()
	brandId!: number;

	@Field(() => Float)
	@IsNumber()
	rate!: number;
}
