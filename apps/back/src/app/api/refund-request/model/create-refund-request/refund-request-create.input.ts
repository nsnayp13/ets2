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

	/** Письмо на возврат для финального submit. Для создания draft не требуется. */
	@Field(() => String, { nullable: true })
	returnLetterFileId?: string | null;

	/** Оригинальное имя приложенного письма на возврат для финального submit. */
	@Field(() => String, { nullable: true })
	returnLetterFileName?: string | null;

	/** Идентификаторы прочих приложенных файлов для финального submit (необязательно). */
	@Field(() => [String], { nullable: true })
	otherAttachmentIds?: string[] | null;

	/** Идентификаторы прочих приложенных файлов с исходными именами для финального submit. */
	@Field(() => [RefundRequestAttachmentRefInput], { nullable: true })
	@Type(() => RefundRequestAttachmentRefInput)
	otherAttachments?: RefundRequestAttachmentRefInput[] | null;

	/** Дополнительные вложения для подтипов причины "Качество" на финальном submit. */
	@Field(() => RefundRequestQualityAttachmentsInput, { nullable: true })
	@Type(() => RefundRequestQualityAttachmentsInput)
	qualityAttachments?: RefundRequestQualityAttachmentsInput | null;

	/** Открытые возвраты по выбранному УПД, которые нужно закрыть при создании новой заявки. */
	@Field(() => [RefundRequestIdScalar], { nullable: true })
	recentRequestIds?: RefundRequestId[] | null;
}
