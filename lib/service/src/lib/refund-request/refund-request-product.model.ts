import { Field, Float, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class BrandModel {
	@Field(() => String)
	id: string;
	@Field(() => String, { nullable: true })
	code?: string;
}

@ObjectType()
export class RefundRequestReasonModel {
	@Field(() => String)
	id: string;
	@Field(() => String)
	name: string;
}

@ObjectType()
export class RefundRequestStatusModel {
	@Field(() => String)
	id: string;
	@Field(() => String)
	name: string;
}

@ObjectType()
export class ResponsibleModel {
	@Field(() => String)
	id: string;
	@Field(() => String, { nullable: true })
	lastName?: string;
	@Field(() => String, { nullable: true })
	name?: string;
}

@ObjectType()
export class DepartmentModel {
	@Field(() => String)
	id: string;
	@Field(() => String, { nullable: true })
	title?: string;
}

@ObjectType()
export class CompanyModel {
	@Field(() => String)
	id: string;
	@Field(() => String, { nullable: true })
	name?: string;
}

@ObjectType()
export class ClientModel {
	@Field(() => String)
	id: string;
	@Field(() => DepartmentModel, { nullable: true })
	department?: DepartmentModel;
	@Field(() => ResponsibleModel, { nullable: true })
	responsible?: ResponsibleModel;
	@Field(() => CompanyModel, { nullable: true })
	company?: CompanyModel;
}

@ObjectType()
export class ClientAccountModel {
	@Field(() => String)
	id: string;
	@Field(() => ClientModel, { nullable: true })
	client?: ClientModel;
}

@ObjectType()
export class CustomerModel {
	@Field(() => String)
	id: string;
	@Field(() => String, { nullable: true })
	email?: string;
	@Field(() => [ClientAccountModel], { nullable: true })
	clientAccounts?: ClientAccountModel[];
}

@ObjectType()
export class ProductModel {
	@Field(() => String)
	id: string;
	@Field(() => String, { nullable: true })
	oem?: string;
	@Field(() => BrandModel, { nullable: true })
	brand?: BrandModel;
}

@ObjectType()
export class RefundRequestModel {
	@Field(() => String)
	id: string;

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
	@Field(() => String)
	id: string;

	@Field(() => Float)
	priceFromDocument: number;

	@Field(() => Float)
	qty: number;

	@Field(() => RefundRequestModel)
	refundRequest: RefundRequestModel;

	@Field(() => ProductModel)
	product: ProductModel;
}
