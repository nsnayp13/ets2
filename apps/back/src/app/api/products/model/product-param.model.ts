import { Field, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class ProductParam {
	@Field(() => Number)
	id: number;

	@Field()
	name: string;

	@Field({ nullable: true })
	value?: string;

	@Field(() => Number, { nullable: true })
	typeId?: number;
}
