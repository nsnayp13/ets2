import { InputType, Field } from '@nestjs/graphql';

@InputType()
export class RefundRequestContractorInput {
	@Field(() => String, { nullable: true })
	title?: string | null;

	@Field(() => String, { nullable: true })
	code1c?: string | null;
}
