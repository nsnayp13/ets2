import { Field, InputType } from '@nestjs/graphql';

@InputType()
export class RefundRequestAttachmentRefInput {
	@Field(() => String)
	id: string;

	@Field(() => String, { nullable: true })
	fileName?: string | null;
}
