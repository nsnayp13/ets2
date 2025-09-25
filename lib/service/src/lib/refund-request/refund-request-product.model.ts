export class BrandModel {
	id: string;
	code?: string;
}

export class RefundRequestReasonModel {
	id: string;
	name: string;
}

export class RefundRequestStatusModel {
	id: string;
	name: string;
}

export class ResponsibleModel {
	id: string;
	lastName?: string;
	name?: string;
}

export class DepartmentModel {
	id: string;
	title?: string;
}

export class CompanyModel {
	id: string;
	name?: string;
}

export class ClientModel {
	id: string;
	department?: DepartmentModel;
	responsible?: ResponsibleModel;
	company?: CompanyModel;
}

export class ClientAccountModel {
	id: string;
	client?: ClientModel;
}

export class CustomerModel {
	id: string;
	email?: string;
	clientAccount?: ClientAccountModel;
}

export class ProductModel {
	id: string;
	oem?: string;
	brand?: BrandModel;
}

export class RefundRequestModel {
	id: string;
	uuid?: string;
	documentNumber?: string;
	dateCreate?: string;
	reason?: RefundRequestReasonModel;
	status?: RefundRequestStatusModel;
	customer?: CustomerModel;
}

export class RefundRequestProductModel {
	id: string;
	priceFromDocument: number;
	qty: number;
	refundRequest: RefundRequestModel;
	product: ProductModel;
}
