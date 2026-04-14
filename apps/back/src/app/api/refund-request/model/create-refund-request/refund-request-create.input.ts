import { InputType, Field } from '@nestjs/graphql';
import { RefundRequestGenerateDocumentInput } from '../generate-refund-document/refund-request-generate-document.input';
import { RefundRequestAttachmentRefInput } from './refund-request-attachment-ref.input';
import { RefundRequestQualityAttachmentsInput } from './refund-request-quality-attachments.input';
import { Type } from 'class-transformer';
import { RefundRequestIdScalar } from '../../refund-request-id.scalar';
import type { RefundRequestId } from '../refund-request-id.type';

@InputType()
export class RefundRequestCreateInput {
	@Field(() => RefundRequestGenerateDocumentInput, {
		description: 'Данные формы (контрагент, контакт, документ, причина, товары)',
	})
	formData: RefundRequestGenerateDocumentInput;

	/** Идентификатор приложенного письма на возврат (из POST /refund/attachments/upload) */
	@Field(() => String)
	returnLetterFileId: string;

	/** Оригинальное имя приложенного письма на возврат. */
	@Field(() => String, { nullable: true })
	returnLetterFileName?: string | null;

	/** Идентификаторы прочих приложенных файлов (необязательно) */
	@Field(() => [String], { nullable: true })
	otherAttachmentIds?: string[] | null;

	/** Идентификаторы прочих приложенных файлов с исходными именами. */
	@Field(() => [RefundRequestAttachmentRefInput], { nullable: true })
	@Type(() => RefundRequestAttachmentRefInput)
	otherAttachments?: RefundRequestAttachmentRefInput[] | null;

	/** Дополнительные вложения для подтипов причины "Качество". */
	@Field(() => RefundRequestQualityAttachmentsInput, { nullable: true })
	@Type(() => RefundRequestQualityAttachmentsInput)
	qualityAttachments?: RefundRequestQualityAttachmentsInput | null;

	/** Открытые возвраты по выбранному УПД, которые нужно закрыть при создании новой заявки. */
	@Field(() => [RefundRequestIdScalar], { nullable: true })
	recentRequestIds?: RefundRequestId[] | null;
}
