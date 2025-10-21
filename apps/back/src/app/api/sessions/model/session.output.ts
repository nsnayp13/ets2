import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class SessionOutput {
	@Field(() => Int)
	id: number;

	@Field(() => Int)
	accountId: number;

	@Field({ nullable: true })
	deviceName?: string | null;

	@Field({ nullable: true })
	ip?: string | null;

	@Field()
	expiresAt: Date;

	@Field({ nullable: true })
	tokenIssuedAt?: Date | null;
}
