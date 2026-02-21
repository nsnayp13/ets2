import { InputType, Field, Int } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import { RefundFormContractorInput } from './refund-form-contractor.input';
import { RefundFormContactInput } from './refund-form-contact.input';
import { RefundFormDocumentInput } from './refund-form-document.input';
import { RefundFormProductInput } from './refund-form-product.input';

@InputType()
export class GenerateRefundDocumentInput {
	@Field(() => RefundFormContractorInput)
	@Type(() => RefundFormContractorInput)
	contractor: RefundFormContractorInput;

	@Field(() => RefundFormContactInput)
	@Type(() => RefundFormContactInput)
	contact: RefundFormContactInput;

	@Field(() => RefundFormDocumentInput)
	@Type(() => RefundFormDocumentInput)
	document: RefundFormDocumentInput;

	@Field(() => Int)
	reasonId: number;

	@Field(() => String, { nullable: true })
	brand?: string | null;

	@Field(() => [RefundFormProductInput])
	@Type(() => RefundFormProductInput)
	products: RefundFormProductInput[];
}
