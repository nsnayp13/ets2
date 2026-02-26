import { Field, InputType, Int } from '@nestjs/graphql';

@InputType()
export class LoyaltyProductParamItemInput {
	@Field(() => Int, { description: 'ID каталогового продукта (product)' })
	productId!: number;

	@Field({ nullable: true, description: 'Значение параметра (размер, цвет и т.д.)' })
	paramValue?: string;
}
