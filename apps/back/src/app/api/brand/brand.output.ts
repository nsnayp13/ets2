import { Field, ObjectType, Int } from '@nestjs/graphql';

@ObjectType()
export class BrandOutput {
	@Field(() => Int)
	id!: number;

	@Field()
	dateCreate!: Date;

	@Field()
	code!: string;

	@Field()
	name!: string;

	@Field(() => Int)
	mainBrandId!: number;

	@Field(() => Boolean)
	treated!: boolean;

	@Field(() => Boolean)
	markDeletion!: boolean;
}
