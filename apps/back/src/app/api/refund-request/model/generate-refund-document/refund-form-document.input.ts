import { InputType, Field } from '@nestjs/graphql';

@InputType()
export class RefundFormDocumentInput {
	@Field(() => String)
	documentNumber: string;

	@Field(() => String)
	documentDate: string;
}
