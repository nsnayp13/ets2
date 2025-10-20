import { Field, Int, Float, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class ClientStatDayOutput {
	@Field(() => Int)
	clientId!: number;

	@Field(() => Float, { nullable: true })
	hitSum?: number;
	@Field(() => Int, { nullable: true })
	hitCount?: number;

	@Field(() => Float, { nullable: true })
	orderSum?: number;
	@Field(() => Int, { nullable: true })
	orderCount?: number;

	@Field(() => Float, { nullable: true })
	saleSum?: number;
	@Field(() => Float, { nullable: true })
	saleCostSum?: number;

	@Field(() => Float, { nullable: true })
	accountsReceivable?: number;
	@Field(() => Float, { nullable: true })
	outstandingReceivables?: number;
	@Field(() => Float, { nullable: true })
	forthcomingReceivables?: number;

	@Field(() => Int, { nullable: true })
	daysAccountsReceivable?: number;
	@Field(() => Int, { nullable: true })
	daysPastDue?: number;

	@Field(() => Int, { nullable: true })
	callCount?: number;
	@Field(() => Int, { nullable: true })
	callDuration?: number;

	@Field(() => Float, { nullable: true })
	cashInflow?: number;

	@Field(() => Int, { nullable: true })
	taskCntManual?: number;
	@Field(() => Int, { nullable: true })
	taskCntDoneManual?: number;
	@Field(() => Int, { nullable: true })
	taskCntExpiredManual?: number;
	@Field(() => Int, { nullable: true })
	taskCntAuto?: number;
	@Field(() => Int, { nullable: true })
	taskCntDoneAuto?: number;
	@Field(() => Int, { nullable: true })
	taskCntExpiredAuto?: number;

	@Field(() => Int, { nullable: true })
	hitsCount?: number;
	@Field(() => Float, { nullable: true })
	hitsPrice?: number;
	@Field(() => Int, { nullable: true })
	hitsUniqCount?: number;
	@Field(() => Float, { nullable: true })
	hitsUniqPrice?: number;
	@Field(() => Int, { nullable: true })
	hitsNalCount?: number;
	@Field(() => Float, { nullable: true })
	hitsNalPrice?: number;
	@Field(() => Int, { nullable: true })
	hitsUniqNalCount?: number;
	@Field(() => Float, { nullable: true })
	hitsUniqNalPrice?: number;

	@Field(() => Int, { nullable: true })
	ordersCount?: number;
	@Field(() => Float, { nullable: true })
	ordersSum?: number;

	@Field(() => Int, { nullable: true })
	hitsOrderedCount?: number;
	@Field(() => Float, { nullable: true })
	hitsOrderedSum?: number;

	@Field(() => Float, { nullable: true })
	orderUniqNalPrice?: number;

	@Field(() => Int, { nullable: true })
	hitsMobile?: number;

	@Field(() => Float, { nullable: true })
	orderSumFast?: number;

	@Field(() => Float, { nullable: true })
	hitsUniqNalPriceFast?: number;
}
