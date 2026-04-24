import { Field, InputType } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import { IsArray, IsInt, IsOptional, ValidateNested } from 'class-validator';
import { RefundRequestIdScalar } from '../../refund-request-id.scalar';
import type { RefundRequestId } from '../refund-request-id.type';
import { RefundRequestAttachmentRefInput } from './refund-request-attachment-ref.input';
import { RefundRequestQualityAttachmentsInput } from './refund-request-quality-attachments.input';

@InputType()
export class RefundRequestSubmitInput {
	@Field(() => RefundRequestIdScalar)
	@IsInt()
	refundRequestId: RefundRequestId;

	/** Подписанное письмо на возврат. Валидируется сервером при финальном submit. */
	@Field(() => RefundRequestAttachmentRefInput, { nullable: true })
	@Type(() => RefundRequestAttachmentRefInput)
	@ValidateNested()
	@IsOptional()
	returnLetterAttachment?: RefundRequestAttachmentRefInput | null;

	/** Дополнительные вложения, которые должны появиться в initial chat messages после submit. */
	@Field(() => [RefundRequestAttachmentRefInput], { nullable: true })
	@Type(() => RefundRequestAttachmentRefInput)
	@ValidateNested({ each: true })
	@IsOptional()
	@IsArray()
	otherAttachments?: RefundRequestAttachmentRefInput[] | null;

	/** Вложения для сценариев качества. Обязательные группы валидируются на сервере. */
	@Field(() => RefundRequestQualityAttachmentsInput, { nullable: true })
	@Type(() => RefundRequestQualityAttachmentsInput)
	@ValidateNested()
	@IsOptional()
	qualityAttachments?: RefundRequestQualityAttachmentsInput | null;

	/** Открытые возвраты по выбранному УПД, которые нужно закрыть после финального submit. */
	@Field(() => [RefundRequestIdScalar], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsInt({ each: true })
	recentRequestIds?: RefundRequestId[] | null;
}
