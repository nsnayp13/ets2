import { Field, ObjectType, Int } from '@nestjs/graphql';

@ObjectType()
export class StatObjectDto {
	@Field(() => Int)
	month1: number;
	@Field(() => Int)
	month2: number;
	@Field(() => Int)
	month3: number;
	@Field(() => Int)
	month4: number;
	@Field(() => Int)
	month5: number;
	@Field(() => Int)
	month6: number;
}

@ObjectType()
export class StatRealIdsObjectDto {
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

	@Field(() => StatObjectDto)
	stat: StatObjectDto;

	@Field(() => StatRealIdsObjectDto)
	statRealIds: StatRealIdsObjectDto;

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
