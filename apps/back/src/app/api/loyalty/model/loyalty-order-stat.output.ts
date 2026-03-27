import { Field, Float, Int, ObjectType } from '@nestjs/graphql';

/**
 * Output для строки отчёта заказов лояльности.
 * Содержит только примитивы и ID; company, responsible, department, loyaltyProductParam
 * разрешаются через @ResolveField и DataLoaders.
 */
@ObjectType()
export class LoyaltyOrderStatOutput {
	@Field(() => Int)
	id: number;

	@Field(() => Float)
	price: number;

	@Field(() => Float)
	currentPrice: number;

	@Field(() => Int)
	qty: number;

	@Field(() => Int)
	type: number;

	@Field(() => Int, { nullable: true })
	companyId: number | null;

	@Field(() => Int, { nullable: true })
	responsibleId: number | null;

	@Field(() => Int, { nullable: true })
	departmentId: number | null;

	@Field(() => Int)
	orderId: number;

	@Field(() => Date)
	orderDateCreate: Date;

	@Field(() => Float)
	orderSumWirksam: number;

	@Field(() => Float, { nullable: true })
	basketProgramMinSum: number | null;

	@Field(() => String)
	loyaltyProductParamId: string;
}
