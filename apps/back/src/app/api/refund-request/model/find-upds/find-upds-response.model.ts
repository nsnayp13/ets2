import { ObjectType, Field } from '@nestjs/graphql';
import { UpdDocumentType } from './upd-document.model';
import { UpdContactsType } from './upd-contacts.model';

/** Ответ findUpds: список УПД и список контактов контрагента (для формы создания возврата). */
@ObjectType()
export class FindUpdsResponseType {
	@Field(() => [UpdDocumentType])
	updDocuments: UpdDocumentType[];

	@Field(() => UpdContactsType)
	contacts: UpdContactsType;
}
