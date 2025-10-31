import { Field, ObjectType, Int, Float } from '@nestjs/graphql';
import { LoyaltyOrderStatInterface } from '@ets/service';
import { LoyaltyProductParamDto } from './loyalty-product-param.dto';
import { CompanyDto } from '../../reports/dto/company.dto';
import { OrderDto } from '../../reports/dto/order.dto';

@ObjectType()
export class LoyaltyOrderStatDto implements LoyaltyOrderStatInterface {
	@Field(() => Int)
	id: number;

	@Field(() => Float)
	price: number;

	@Field(() => Int)
	qty: number;

	@Field(() => LoyaltyProductParamDto)
	loyaltyProductParam: LoyaltyProductParamDto;

	@Field(() => CompanyDto)
	company: CompanyDto;

	@Field(() => OrderDto)
	order: OrderDto;

	@Field(() => Int)
	type: number;
}
