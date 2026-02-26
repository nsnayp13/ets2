import { Field, InputType } from '@nestjs/graphql';
import { IsNumber, IsOptional, IsString } from 'class-validator';
import { BigIntScalar } from '../../../scalars/bigint.scalar';

@InputType()
export class LoyaltyProductParamItemInput {
	@Field(() => BigIntScalar, { description: 'ID каталогового продукта (product)' })
	@IsNumber()
	productId!: number;

	@Field({ nullable: true, description: 'Значение параметра (размер, цвет и т.д.)' })
	@IsOptional()
	@IsString()
	paramValue?: string;
}
