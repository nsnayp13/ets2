import { InputType, Field } from '@nestjs/graphql';
import { GenerateRefundDocumentInput } from '../generate-refund-document/generate-refund-document.input';

@InputType()
export class CreateRefundRequestInput {
	@Field(() => GenerateRefundDocumentInput, {
		description: 'Данные формы (контрагент, контакт, документ, причина, товары)',
	})
	formData: GenerateRefundDocumentInput;

	/** Идентификатор приложенного письма на возврат (из POST /refund/attachments/upload) */
	@Field(() => String)
	returnLetterFileId: string;

	/** Идентификаторы прочих приложенных файлов (необязательно) */
	@Field(() => [String], { nullable: true })
	otherAttachmentIds?: string[] | null;
}
