import { InputType, Field, Int } from '@nestjs/graphql';

@InputType()
export class RefundBrandResponsibleUpdateInput {
	@Field(() => Int)
	id: number;

	@Field(() => Int)
	userId: number;

	@Field(() => Int)
	brandId: number;
}
