import { Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/core';
import { RefundRequestProductsEntity } from './refund-request-products.entity';

@Injectable()
export class RefundRequestService {
	constructor(private readonly em: EntityManager) {}

	async getRefundRequestProducts() {
		return this.em.getRepository(RefundRequestProductsEntity).find(
			{ refundRequest: { status: { id: { $nin: [1, 3] } } } },
			{
				fields: [
					'id',
					'priceFromDocument',
					'qty',
					'refundRequest.id',
					'refundRequest.dateCreate',
					'refundRequest.customer',
					'refundRequest.documentNumber',
					'refundRequest.uuid',
					'refundRequest.reason',
					'refundRequest.status',
					'refundRequest.customer.clientAccount.client.department.title',
					'refundRequest.customer.clientAccount.client.responsible.id',
					'refundRequest.customer.clientAccount.client.responsible.lastName',
					'refundRequest.customer.clientAccount.client.responsible.name',
					'refundRequest.customer.clientAccount.client.company.name',
					'product.oem',
					'product.brand.code',
				],
				populate: [
					'refundRequest.customer.clientAccount.client.department',
					'refundRequest.customer.clientAccount.client.responsible',
					'refundRequest.customer.clientAccount.client.company',
					'refundRequest.reason',
					'refundRequest.status',
					'product',
					'product.brand',
				],
			},
		);
	}
}
