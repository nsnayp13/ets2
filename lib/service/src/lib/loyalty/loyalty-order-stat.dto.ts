import { Field, ObjectType, Int, Float } from '@nestjs/graphql';

@ObjectType()
export class LoyaltyProductParamDto {
	@Field(() => String)
	id: string;

	@Field(() => String)
	name: string;

	@Field(() => String, { nullable: true })
	param?: string;
}

@ObjectType()
export class CompanyDto {
	@Field(() => Int, { nullable: true })
	id?: number;

	@Field(() => String, { nullable: true })
	name?: string;

	@Field(() => Int, { nullable: true })
	responsibleId?: number;

	@Field(() => Int, { nullable: true })
	departmentId?: number;
}

@ObjectType()
export class OrderDto {
	@Field(() => Date)
	dateCreate: Date;

	@Field(() => Int)
	id: number;

	@Field(() => Float)
	sumWirksam: number;
}

@ObjectType()
export class LoyaltyOrderStatDto {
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
