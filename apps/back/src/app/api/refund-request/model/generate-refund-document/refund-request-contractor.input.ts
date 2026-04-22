import { InputType, Field } from '@nestjs/graphql';

@InputType()
export class RefundRequestContractorInput {
	@Field(() => String, { nullable: true })
	title?: string | null;

	/** Полное наименование контрагента (как в письме / УПД); для `${contractor_name}` в шаблонах возврата. */
	@Field(() => String, { nullable: true })
	fullName?: string | null;

	@Field(() => String, { nullable: true })
	code1c?: string | null;
}
