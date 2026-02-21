import { ObjectType, Field } from '@nestjs/graphql';
import { UpdContactType } from './upd-contact.model';

@ObjectType()
export class UpdContactsType {
	@Field(() => [UpdContactType])
	list: UpdContactType[];
}
