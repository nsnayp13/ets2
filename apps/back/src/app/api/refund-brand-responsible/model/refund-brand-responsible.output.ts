import { ObjectType, Field, Int } from '@nestjs/graphql';

@ObjectType()
export class RefundBrandResponsibleUserOutput {
	@Field(() => Int)
	id: number;

	@Field({ nullable: true })
	name?: string;

	@Field({ nullable: true })
	secondName?: string;

	@Field({ nullable: true })
	lastName?: string;

	@Field({ nullable: true })
	email?: string;
}

@ObjectType()
export class RefundBrandResponsibleBrandOutput {
	@Field(() => Int)
	id: number;

	@Field()
	name: string;

	@Field({ nullable: true })
	code?: string;
}

@ObjectType()
export class RefundBrandResponsibleOutput {
	@Field(() => Int)
	id: number;

	@Field(() => Int)
	userId: number;

	@Field(() => Int)
	brandId: number;

	@Field(() => RefundBrandResponsibleUserOutput)
	user: RefundBrandResponsibleUserOutput;

	@Field(() => RefundBrandResponsibleBrandOutput)
	brand: RefundBrandResponsibleBrandOutput;
}
