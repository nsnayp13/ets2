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
					'refundRequest.customer.clientAccounts.client.department.title',
					'refundRequest.customer.clientAccounts.client.responsible.id',
					'refundRequest.customer.clientAccounts.client.responsible.lastName',
					'refundRequest.customer.clientAccounts.client.responsible.name',
					'refundRequest.customer.clientAccounts.client.company.name',
					'product.oem',
					'product.brand.code',
				],
				populate: [
					'refundRequest.customer.clientAccounts.client.department',
					'refundRequest.customer.clientAccounts.client.responsible',
					'refundRequest.customer.clientAccounts.client.company',
					'refundRequest.reason',
					'refundRequest.status',
					'product',
					'product.brand',
				],
			},
		);
	}
}
