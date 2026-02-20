import { InputType, Field, Int } from '@nestjs/graphql';
import { IsInt, IsNumber } from 'class-validator';

@InputType()
export class RefundBrandResponsibleUpdateInput {
	@Field(() => Int)
	@IsInt()
	id: number;

	@Field(() => Int)
	@IsInt()
	userId: number;

	@Field(() => Int)
	@IsInt()
	brandId: number;
}
