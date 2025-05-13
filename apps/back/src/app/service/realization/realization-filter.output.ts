import { InterfaceType, ObjectType, Field, ID, Float, createUnionType, Int } from '@nestjs/graphql';

import { registerEnumType } from '@nestjs/graphql';

export enum GroupBy {
	CUSTOMER = 'customerId',
	AUTHOR = 'authorId',
	MONTH = 'month',
}

registerEnumType(GroupBy, {
	name: 'GroupBy',
	description: 'Field to group sales by',
});

@ObjectType()
export class SaleSummary {
	@Field(() => Int, { nullable: true })
	customerId?: string;

	@Field(() => Int, { nullable: true })
	authorId?: number;

	@Field({ nullable: true })
	month?: string;

	@Field(() => Int)
	sum: number;

	@Field(() => Int)
	margin: number;
}
