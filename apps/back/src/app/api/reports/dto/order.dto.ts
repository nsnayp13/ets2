import { Field, ObjectType, Int, Float } from '@nestjs/graphql';
import { OrderInterface } from '@ets/service';

@ObjectType()
export class OrderDto implements OrderInterface {
	@Field(() => Date)
	dateCreate: Date;

	@Field(() => Int)
	id: number;

	@Field(() => Float)
	sumWirksam: number;
}
