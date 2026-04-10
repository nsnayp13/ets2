import { Field, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class PricelistForceLatestAutoloadEmailPayload {
	@Field()
	ok!: boolean;

	@Field({ nullable: true })
	message?: string | null;
}
