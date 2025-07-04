import { Field, ObjectType, Int } from '@nestjs/graphql';

@ObjectType()
export class LoyaltyReportStatDto {
	@Field(() => String)
	id: string;

	@Field(() => String)
	loayltyProductId: string;

	@Field(() => Number)
	department_id: number;

	@Field(() => Number)
	rest: number;

	@Field(() => Number)
	qtyReserve: number;

	@Field(() => Number)
	qtyTransit: number;

	@Field(() => Number)
	qtyReserveTransit: number;

	@Field(() => String)
	name: string;

	@Field(() => String)
	param: string;

	@Field(() => [Int])
	stat: number[];

	@Field(() => [[Int]])
	statRealIds: number[][];

	@Field(() => String)
	article: string;

	@Field(() => String)
	brand: string;

	@Field(() => Boolean)
	selfmade: boolean;

	@Field(() => Boolean)
	enabled: boolean;

	@Field(() => Number)
	price: number;

	@Field(() => Number, { nullable: true })
	priceWirksam?: number;
}
