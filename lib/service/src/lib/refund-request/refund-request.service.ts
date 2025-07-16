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
					'product.oem',
					'product.brand',
					'product.brand.code',
				],
				populate: [
					'refundRequest.customer',
					'refundRequest.reason',
					'refundRequest.status',
					'product',
					'product.brand',
				],
			},
		);
	}
}
