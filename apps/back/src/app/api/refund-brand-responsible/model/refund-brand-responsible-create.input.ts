import { InputType, Field, Int } from '@nestjs/graphql';
import { IsInt, IsNumber } from 'class-validator';

@InputType()
export class RefundBrandResponsibleCreateInput {
	@Field(() => Int)
	@IsInt()
	userId: number;

	@Field(() => Int)
	@IsInt()
	brandId: number;
}
