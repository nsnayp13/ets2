import { Field, InputType, Int } from '@nestjs/graphql';
import { IsEnum, IsInt, IsOptional, IsString } from 'class-validator';
import type { RefundRequestId } from './refund-request-id.type';
import { RefundRequestIdScalar } from '../refund-request-id.scalar';
import { RefundRequestViewerMode } from './refund-request-viewer-mode.enum';

@InputType()
export class RefundRequestChatMessageSendInput {
	@Field(() => RefundRequestIdScalar)
	@IsInt()
	refundRequestId: RefundRequestId;

	@Field(() => String)
	@IsString()
	text: string;

	@Field(() => RefundRequestViewerMode)
	@IsEnum(RefundRequestViewerMode)
	viewerMode: RefundRequestViewerMode;

	/** Идентификаторы файлов из `public.file` (POST /files/upload, folder=refund_site_files → NAS `uploads/refund/attachments/`) */
	@Field(() => [Int], { nullable: true })
	@IsOptional()
	fileIds?: number[] | null;
}
