import { Field, Float, InputType, Int } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import { IsInt, IsNumber, Min, IsPositive } from 'class-validator';

/**
 * Одна строка черновика для {@link AdminOrderCreateFromLinesInput}.
 * Цена — уже итоговая с фронта (наценка/скидка); бек только валидирует и сохраняет.
 */
@InputType()
export class AdminOrderCreateFromLinesLineInput {
	@Field(() => Int)
	@IsInt()
	offerId!: number;

	@Field(() => Float)
	@IsNumber()
	@IsPositive()
	qty!: number;

	@Field(() => Float)
	@IsNumber()
	@Min(0)
	price!: number;
}
