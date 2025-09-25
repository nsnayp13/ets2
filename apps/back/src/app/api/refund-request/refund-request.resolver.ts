import { Resolver, Query } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { RefundRequestService } from '@ets/service';
import { RefundRequestProductModel } from './model/refund-request-product.model';
import { AuthGuard } from '../../guards/auth.guard';

@Resolver()
@UseGuards(AuthGuard)
export class RefundRequestResolver {
	constructor(private readonly refundRequestService: RefundRequestService) {}

	@Query(() => [RefundRequestProductModel])
	async getRefundRequestProducts(): Promise<RefundRequestProductModel[]> {
		const entities = await this.refundRequestService.getRefundRequestProducts();
		return entities.map((entity: any) => ({
			id: entity.id,
			priceFromDocument: entity.priceFromDocument,
			qty: entity.qty,
			refundRequest: entity.refundRequest && {
				id: entity.refundRequest.id,
				uuid: entity.refundRequest.uuid,
				documentNumber: entity.refundRequest.documentNumber,
				dateCreate: entity.refundRequest.dateCreate?.toISOString(),
				reason: entity.refundRequest.reason && {
					id: entity.refundRequest.reason.id,
					name: entity.refundRequest.reason.name,
				},
				status: entity.refundRequest.status && {
					id: entity.refundRequest.status.id,
					name: entity.refundRequest.status.name,
				},
				customer: entity.refundRequest.customer && {
					id: entity.refundRequest.customer.id,
					email: entity.refundRequest.customer.email,
					clientAccount: entity.refundRequest.customer.clientAccount && {
						id: entity.refundRequest.customer.clientAccount.id,
						client: entity.refundRequest.customer.clientAccount.client && {
							id: entity.refundRequest.customer.clientAccount.client.id,
							department: entity.refundRequest.customer.clientAccount.client
								.department && {
								id: entity.refundRequest.customer.clientAccount.client.department
									.id,
								title: entity.refundRequest.customer.clientAccount.client.department
									.title,
							},
							responsible: entity.refundRequest.customer.clientAccount.client
								.responsible && {
								id: entity.refundRequest.customer.clientAccount.client.responsible
									.id,
								lastName:
									entity.refundRequest.customer.clientAccount.client.responsible
										.lastName,
								name: entity.refundRequest.customer.clientAccount.client.responsible
									.name,
							},
							company: entity.refundRequest.customer.clientAccount.client.company && {
								id: entity.refundRequest.customer.clientAccount.client.company.id,
								name: entity.refundRequest.customer.clientAccount.client.company
									.name,
							},
						},
					},
				},
			},
			product: entity.product && {
				id: entity.product.id,
				oem: entity.product.oem,
				brand: entity.product.brand && {
					id: entity.product.brand.id,
					code: entity.product.brand.code,
				},
			},
		}));
	}
}
