import { ObjectType, Field } from '@nestjs/graphql';

@ObjectType()
export class RefundRequestUpdContactOutput {
	@Field(() => String)
	fullName: string;

	@Field(() => String, { description: 'ФИО в родительном падеже (для шаблона письма)' })
	fullNameRp: string;

	@Field(() => String, { nullable: true })
	fullNameShort?: string;

	@Field(() => String)
	position: string;

	@Field(() => String, { description: 'Должность в родительном падеже (для шаблона)' })
	positionRp: string;
}
