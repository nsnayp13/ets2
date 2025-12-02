import { ObjectType, Field, Int, Float } from '@nestjs/graphql';
import { BigIntScalar } from '../../../scalars/bigint.scalar';

@ObjectType()
export class SaleSummary {
	@Field(() => Int, { nullable: true })
	authorId?: number;

	@Field(() => Int, { nullable: true })
	brandId?: number;

	@Field(() => BigIntScalar, { nullable: true })
	productId?: number;

	@Field(() => Int, { nullable: true })
	departmentId?: number;

	@Field(() => Int, { nullable: true })
	sectionId?: number;

	@Field(() => Int, { nullable: true })
	clientId?: number;

	@Field(() => Int, { nullable: true })
	groupId?: number;

	@Field({ nullable: true })
	day?: string;

	@Field({ nullable: true })
	month?: string;

	@Field({ nullable: true })
	year?: string;

	@Field(() => Float)
	sum: number;

	@Field(() => Float)
	margin: number;

	@Field(() => Float)
	costsum: number;

	@Field(() => Float)
	profit: number;
}
