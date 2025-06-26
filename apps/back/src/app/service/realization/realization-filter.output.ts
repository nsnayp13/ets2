import { ObjectType, Field, Int, Float } from '@nestjs/graphql';

import { registerEnumType } from '@nestjs/graphql';

export enum GroupBy {
	AUTHOR = 'authorId',
	MONTH = 'month',
	BRAND = 'brandId',
	PRODUCT = 'productId',
	DEPARTMENT = 'departmentId',
	DAY = 'day',
	YEAR = 'year',
	GROUP = 'groupId',
}

registerEnumType(GroupBy, {
	name: 'GroupBy',
	description: 'Field to group sales by',
});

@ObjectType()
export class SaleSummary {
	@Field(() => Int, { nullable: true })
	authorId?: number;

	@Field(() => Int, { nullable: true })
	brandId?: number;

	@Field(() => Int, { nullable: true })
	productId?: number;

	@Field(() => Int, { nullable: true })
	departmentId?: number;

	@Field(() => Int, { nullable: true })
	groupId?: number;

	@Field({ nullable: true })
	day?: string;

	@Field({ nullable: true })
	month?: string;

	@Field({ nullable: true })
	year?: string;

	@Field(() => Float)
	sum: number;

	@Field(() => Float)
	margin: number;

	@Field(() => Float)
	costsum: number;

	@Field(() => Float)
	profit: number;
}
