import { InputType, Field, Int } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import { RefundRequestContractorInput } from './refund-request-contractor.input';
import { RefundRequestContactInput } from './refund-request-contact.input';
import { RefundRequestDocumentInput } from './refund-request-document.input';
import { RefundRequestProductInput } from './refund-request-product.input';

@InputType()
export class RefundRequestGenerateDocumentInput {
	@Field(() => RefundRequestContractorInput)
	@Type(() => RefundRequestContractorInput)
	contractor: RefundRequestContractorInput;

	@Field(() => RefundRequestContactInput)
	@Type(() => RefundRequestContactInput)
	contact: RefundRequestContactInput;

	@Field(() => RefundRequestDocumentInput)
	@Type(() => RefundRequestDocumentInput)
	document: RefundRequestDocumentInput;

	@Field(() => Int)
	reasonId: number;

	@Field(() => String, { nullable: true })
	brand?: string | null;

	@Field(() => [RefundRequestProductInput])
	@Type(() => RefundRequestProductInput)
	products: RefundRequestProductInput[];
}
