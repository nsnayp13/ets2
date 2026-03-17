import { ObjectType, Field, Int } from '@nestjs/graphql';

/** Один элемент = есть связь (запись), значит право есть. Нет в списке = права нет. */
@ObjectType()
export class ComponentUserRightOutput {
	@Field(() => Int)
	componentId: number;
}
