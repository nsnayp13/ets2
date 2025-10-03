import { Field, ObjectType, Int, Float } from '@nestjs/graphql';
import { PriceListUpdateType } from '@ets/service';

@ObjectType()
export class PriceListModel implements PriceListUpdateType {
	@Field(() => Int)
	id: number;

	@Field(() => String, { nullable: true })
	dateCreate?: string;

	@Field(() => String)
	status?: string;

	@Field(() => String)
	currencyId?: string;

	@Field(() => Int, { nullable: true })
	deliveryDays?: number;

	@Field(() => Float)
	coef?: number;

	@Field(() => String)
	name?: string;

	@Field(() => String, { nullable: true })
	priceCode1c?: string;

	@Field(() => Int, { nullable: true })
	updateDays?: number;

	@Field(() => Boolean, { nullable: true })
	trusted?: boolean;

	@Field(() => Int)
	partnerId?: number;

	@Field(() => Int)
	type?: number;

	@Field(() => Int, { nullable: true })
	deliveryProb?: number;

	@Field(() => Int, { nullable: true })
	deliveryProbId?: number;

	@Field(() => String, { nullable: true })
	minSum?: string;

	@Field(() => Int)
	multiplicitySaleTemplateId?: number;

	// Auto loading поля
	@Field(() => [String], { nullable: true })
	autoLoadingFormulas?: string[];

	@Field(() => String, { nullable: true })
	autoLoadingEmail?: string;

	@Field(() => Boolean, { nullable: true })
	autoLoadingEnabled?: boolean;

	@Field(() => String, { nullable: true })
	onecId?: string;
}
