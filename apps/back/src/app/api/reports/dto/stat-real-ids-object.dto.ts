import { Field, ObjectType, Int } from '@nestjs/graphql';
import { StatRealIdsObjectInterface } from '@ets/service';

@ObjectType()
export class StatRealIdsObjectDto implements StatRealIdsObjectInterface {
	@Field(() => [Int])
	month1: number[];
	@Field(() => [Int])
	month2: number[];
	@Field(() => [Int])
	month3: number[];
	@Field(() => [Int])
	month4: number[];
	@Field(() => [Int])
	month5: number[];
	@Field(() => [Int])
	month6: number[];
}
