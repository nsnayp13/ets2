import { ObjectType, Field, Int } from '@nestjs/graphql';

@ObjectType()
export class ComponentUserRightOutput {
	@Field(() => Int)
	componentId: number;

	@Field(() => Boolean)
	read: boolean;

	@Field(() => Boolean)
	write: boolean;
}
