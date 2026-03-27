import { InputType, Field } from '@nestjs/graphql';

@InputType()
export class RefundRequestContactInput {
	@Field(() => String, { nullable: true })
	fullName?: string | null;

	@Field(() => String, { nullable: true })
	position?: string | null;

	/** ФИО в родительном падеже (как в УПД: ФИОПолноеРП) — для шаблона */
	@Field(() => String, { nullable: true })
	fullNameRp?: string | null;

	/** Должность в родительном падеже (как в УПД: ДолжностьРП) — для шаблона */
	@Field(() => String, { nullable: true })
	positionRp?: string | null;
}
