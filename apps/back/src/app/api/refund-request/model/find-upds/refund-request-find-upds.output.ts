import { ObjectType, Field } from '@nestjs/graphql';
import { RefundRequestUpdDocumentOutput } from './refund-request-upd-document.output';
import { RefundRequestUpdContactsOutput } from './refund-request-upd-contacts.output';

/** Ответ findUpds: список УПД и список контактов контрагента (для формы создания возврата). */
@ObjectType()
export class RefundRequestFindUpdsOutput {
	@Field(() => [RefundRequestUpdDocumentOutput])
	updDocuments: RefundRequestUpdDocumentOutput[];

	@Field(() => RefundRequestUpdContactsOutput)
	contacts: RefundRequestUpdContactsOutput;
}
