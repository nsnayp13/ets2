import { InputType, Field, Int } from '@nestjs/graphql';

@InputType()
export class RefundBrandResponsibleCreateInput {
	@Field(() => Int)
	userId: number;

	@Field(() => Int)
	brandId: number;
}
