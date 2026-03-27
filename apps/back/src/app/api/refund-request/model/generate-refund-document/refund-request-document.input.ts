import { InputType, Field } from '@nestjs/graphql';

@InputType()
export class RefundRequestDocumentInput {
	@Field(() => String)
	documentNumber: string;

	@Field(() => String)
	documentDate: string;
}
