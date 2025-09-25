import { Field, ObjectType } from '@nestjs/graphql';
import { LoyaltyProductParamInterface } from '@ets/service';

@ObjectType()
export class LoyaltyProductParamDto implements LoyaltyProductParamInterface {
	@Field(() => String)
	id: string;

	@Field(() => String)
	name: string;

	@Field(() => String, { nullable: true })
	param?: string;
}
