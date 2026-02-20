import { InputType, Field, Int } from '@nestjs/graphql';

@InputType()
export class RefundDocumentUploadInput {
	@Field(() => Int)
	refundBrandResponsibleId: number;

	@Field()
	fileName: string;

	@Field()
	filePath: string;
}
