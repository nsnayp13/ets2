import { Field, InputType, Int } from '@nestjs/graphql';
import { IsInt, IsOptional, IsString } from 'class-validator';

@InputType()
export class SendRefundRequestChatMessageInput {
	@Field(() => Int)
	@IsInt()
	refundRequestId: number;

	@Field(() => String)
	@IsString()
	text: string;

	/** Идентификаторы файлов, загруженных через POST /files/upload (folder=refund-attachments) */
	@Field(() => [Int], { nullable: true })
	@IsOptional()
	fileIds?: number[] | null;
}
