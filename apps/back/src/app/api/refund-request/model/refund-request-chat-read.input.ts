import { Field, InputType } from '@nestjs/graphql';
import { IsEnum, IsInt } from 'class-validator';
import type { RefundRequestId } from './refund-request-id.type';
import { RefundRequestIdScalar } from '../refund-request-id.scalar';
import {
	RefundRequestViewerMode,
} from './refund-request-viewer-mode.enum';

@InputType()
export class RefundRequestChatReadInput {
	@Field(() => RefundRequestIdScalar)
	@IsInt()
	refundRequestId: RefundRequestId;

	@Field(() => RefundRequestViewerMode)
	@IsEnum(RefundRequestViewerMode)
	viewerMode: RefundRequestViewerMode;
}
