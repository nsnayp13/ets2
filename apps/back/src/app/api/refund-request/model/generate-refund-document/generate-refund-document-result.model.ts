import { ObjectType, Field } from '@nestjs/graphql';

@ObjectType()
export class GenerateRefundDocumentResult {
	@Field(() => String, {
		description: 'URL для скачивания архива документов (GET)',
	})
	downloadUrl: string;
}
