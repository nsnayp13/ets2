import { Field, Int, ObjectType } from '@nestjs/graphql';
import { UserExtFieldsType } from '@ets/service';
import { CallProviderOutput } from '../../calls/call-provider/call-provider.output';

@ObjectType()
export class UserExtOutput implements UserExtFieldsType {
	@Field(() => Int)
	id: number;

	@Field({ nullable: true })
	ext: string;

	@Field(() => Int, { nullable: true })
	providerId: number | null;

	@Field(() => CallProviderOutput, { nullable: true })
	provider?: CallProviderOutput;
}
