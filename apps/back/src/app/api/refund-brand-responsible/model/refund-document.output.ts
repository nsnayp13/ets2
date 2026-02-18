import { ObjectType, Field, Int } from '@nestjs/graphql';

@ObjectType()
export class RefundDocumentOutput {
	@Field(() => Int)
	id: number;

	@Field(() => Int)
	refundBrandResponsibleId: number;

	@Field()
	fileName: string;

	@Field({ nullable: true })
	filePath?: string | null;
}
