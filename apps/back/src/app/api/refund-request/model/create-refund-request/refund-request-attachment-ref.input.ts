import { Field, InputType } from '@nestjs/graphql';
import { IsOptional, IsString } from 'class-validator';

@InputType()
export class RefundRequestAttachmentRefInput {
	@Field(() => String)
	@IsString()
	id: string;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	fileName?: string | null;
}
