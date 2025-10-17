import { ObjectType, Field, Int } from '@nestjs/graphql';
import { Period } from '@ets/types/period';
import '../../period/period.graphql';

@ObjectType()
export class UserTableFilterOutput {
	@Field(() => Int)
	id: number;

	@Field()
	dateCreate: Date;

	@Field()
	tableName: string;

	@Field()
	name: string;

	@Field(() => Period, { nullable: true })
	dateSuggestType?: Period;

	@Field()
	dxState: string; // JSON строка с состоянием DevExtreme

	@Field()
	shared: boolean;

	@Field(() => Int)
	userId: number;
}
