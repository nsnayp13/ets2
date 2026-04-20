import { Field, InputType, Int } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import { IsArray, IsInt, IsOptional, IsString, ValidateNested } from 'class-validator';
import { AdminOrderCreateFromLinesLineInput } from './admin-order-create-from-lines-line.input';

/**
 * Вход админ-мутации создания **нового** заказа из строк черновика (копия заказа без правок исходника).
 */
@InputType()
export class AdminOrderCreateFromLinesInput {
	@Field(() => Int)
	@IsInt()
	accountId!: number;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	comment?: string | null;

	@Field(() => [AdminOrderCreateFromLinesLineInput])
	@IsArray()
	@ValidateNested({ each: true })
	@Type(() => AdminOrderCreateFromLinesLineInput)
	lines!: AdminOrderCreateFromLinesLineInput[];
}
