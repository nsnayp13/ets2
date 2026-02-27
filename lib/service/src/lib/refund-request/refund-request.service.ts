import { Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/core';
import { RefundRequestEntity } from './refund-request.entity';
import { RefundRequestProductsEntity } from './refund-request-products.entity';

@Injectable()
export class RefundRequestService {
	constructor(private readonly em: EntityManager) {}

	async getRefundRequestsByAccount(accountId: number) {
		return this.em.getRepository(RefundRequestEntity).find(
			{ customer: { id: accountId } },
			{
				populate: ['contractor', 'status', 'reason'],
				orderBy: { dateCreate: 'desc' },
			},
		);
	}

	async getById(id: number, accountId: number) {
		return this.em.findOne(
			RefundRequestEntity,
			{ id, customer: { id: accountId } },
			{ populate: ['contractor', 'status', 'reason'] },
		);
	}

	/** Поиск заявки по key (uuid или числовой id в строке) для текущего аккаунта */
	async getByKey(key: string, accountId: number) {
		if (!key?.trim()) return null;
		const byUuid = await this.em.findOne(
			RefundRequestEntity,
			{ uuid: key.trim(), customer: { id: accountId } },
			{ populate: ['contractor', 'status', 'reason'] },
		);
		if (byUuid) return byUuid;
		const numId = parseInt(key, 10);
		if (!Number.isNaN(numId)) {
			return this.getById(numId, accountId);
		}
		return null;
	}

	async getProductsByRefundId(refundId: number) {
		return this.em.find(
			RefundRequestProductsEntity,
			{ refundRequest: { id: refundId } },
			{
				populate: ['product'],
			},
		);
	}

	async getByUuid(uuid: string) {
		return this.em.findOne(
			RefundRequestEntity,
			{ uuid },
			{ populate: ['contractor', 'status', 'reason', 'customer'] },
		);
	}

	async getByBitrixDealId(dealId: string) {
		return this.em.findOne(
			RefundRequestEntity,
			{ bitrix: { $contains: { dealId } } } as any,
			{ populate: ['contractor', 'status', 'reason', 'customer'] },
		);
	}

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
