import { Field, Int, Float, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class BrandModel {
	@Field(() => Int)
	id: number;
	@Field(() => String, { nullable: true })
	code?: string;
}

@ObjectType()
export class RefundRequestReasonModel {
	@Field(() => Int)
	id: number;
	@Field(() => String)
	name: string;
}

@ObjectType()
export class RefundRequestStatusModel {
	@Field(() => Int)
	id: number;
	@Field(() => String)
	name: string;
}

@ObjectType()
export class CustomerModel {
	@Field(() => Int)
	id: number;
	@Field(() => String, { nullable: true })
	email?: string;
}

@ObjectType()
export class ProductModel {
	@Field(() => Int)
	id: number;
	@Field(() => String, { nullable: true })
	oem?: string;
	@Field(() => BrandModel, { nullable: true })
	brand?: BrandModel;
}

@ObjectType()
export class RefundRequestModel {
	@Field(() => Int)
	id: number;

	@Field(() => String, { nullable: true })
	uuid?: string;

	@Field(() => String, { nullable: true })
	documentNumber?: string;

	@Field(() => String, { nullable: true })
	dateCreate?: string;

	@Field(() => RefundRequestReasonModel, { nullable: true })
	reason?: RefundRequestReasonModel;

	@Field(() => RefundRequestStatusModel, { nullable: true })
	status?: RefundRequestStatusModel;

	@Field(() => CustomerModel, { nullable: true })
	customer?: CustomerModel;
}

@ObjectType()
export class RefundRequestProductModel {
	@Field(() => Int)
	id: number;

	@Field(() => Float)
	priceFromDocument: number;

	@Field(() => Int)
	qty: number;

	@Field(() => RefundRequestModel)
	refundRequest: RefundRequestModel;

	@Field(() => ProductModel)
	product: ProductModel;
}
