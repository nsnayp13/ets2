import { Field, ObjectType, Int } from '@nestjs/graphql';
import { BigIntScalar } from '../../../scalars/bigint.scalar';

@ObjectType()
export class ProductOutput {
	@Field(() => BigIntScalar)
	id!: number;

	@Field()
	dateCreate!: Date;

	@Field()
	oem!: string;

	@Field(() => String, { nullable: true })
	name?: string;

	@Field(() => BigIntScalar, { nullable: true })
	groupId?: number;

	@Field(() => String, { nullable: true })
	weight?: string;

	@Field(() => Int, { nullable: true })
	crossGroupIdOld?: number;

	// FK поля для DataLoaders
	@Field(() => Int)
	brandId!: number;

	@Field(() => Int, { nullable: true })
	typeId?: number;

	@Field(() => Int, { nullable: true })
	crossGroupId?: number;
}
