import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/core';
import { AccountEntity } from '../account/account.entity';
import { ContractorEntity } from '../entity/contractor.entity';
import { ProductEntity } from '../product/product.entity';
import { UserEntity } from '../user/user.entity';
import { BrandEntity } from '../testEntity/brand.entity';
import { RefundRequestEntity } from './refund-request.entity';
import { RefundRequestId } from './refund-request-id.type';
import { RefundRequestProductsEntity } from './refund-request-products.entity';
import { RefundRequestReasonEntity } from './refund-request-reason.entity';
import { RefundRequestStatusEntity } from './refund-request-status.entity';
import { RefundBrandResponsibleEntity } from '../refund/refund-brand-responsible.entity';
import {
	RefundRequestCreateType,
	RefundRequestFilterType,
	RefundRequestQualitySubtypeType,
} from './refund-request.types';
import { RefundRequestRepository } from './refund-request.repository';

@Injectable()
export class RefundRequestService {
	private static readonly CREATED_STATUS_ID = 2;
	private static readonly CANCELLED_STATUS_ID = 3;
	private static readonly CLOSED_STATUS_IDS = [3, 5, 6, 7];
	static readonly ONE_C_CREATE_STATUS_IDS = [6, 7, 8];
	private static readonly QUALITY_REASON_ID = 2;
	private static readonly QUALITY_FALLBACK_RESPONSIBLE_ID = 39;
	private static readonly QUALITY_SUBTYPE_VALUES: RefundRequestQualitySubtypeType[] = [
		'before_installation',
		'after_installation',
	];

	constructor(
		private readonly em: EntityManager,
		private readonly refundRequestRepository: RefundRequestRepository,
	) {}

	filter(filter: RefundRequestFilterType = {}): Promise<RefundRequestEntity[]> {
		return this.refundRequestRepository.filter(filter);
	}

	async getStatuses(): Promise<RefundRequestStatusEntity[]> {
		return this.em.find(RefundRequestStatusEntity, {}, { orderBy: { id: 'asc' } });
	}

	async getResponsibleForRefund(params: {
		customerId?: number | null;
		reasonId?: number | null;
		brandId?: number | null;
	}): Promise<UserEntity | null> {
		const { customerId, reasonId, brandId } = params;

		if (
			reasonId === RefundRequestService.QUALITY_REASON_ID &&
			brandId != null
		) {
			const brandResponsible = await this.em.findOne(
				RefundBrandResponsibleEntity,
				{ brand: { id: brandId } },
				{ populate: ['user'] },
			);
			if (brandResponsible?.user) {
				return brandResponsible.user;
			}

			const fallbackUser = await this.em.findOne(UserEntity, {
				id: RefundRequestService.QUALITY_FALLBACK_RESPONSIBLE_ID,
			});
			if (fallbackUser) {
				return fallbackUser;
			}
		}

		if (!customerId) {
			return null;
		}

		const account = await this.em.findOne(
			AccountEntity,
			{ id: customerId },
			{ populate: ['clientAccount.client.responsible'] },
		);
		return account?.clientAccount?.client?.responsible ?? null;
	}

	async getProductsByRefundRequestIds(
		refundRequestIds: RefundRequestId[],
	): Promise<RefundRequestProductsEntity[]> {
		if (!refundRequestIds.length) {
			return [];
		}
		return this.em.find(
			RefundRequestProductsEntity,
			{ refundRequestId: { $in: refundRequestIds } },
			{ orderBy: { id: 'asc' } },
		);
	}

	async getProductsWithProductByRefundRequestIds(
		refundRequestIds: RefundRequestId[],
	): Promise<RefundRequestProductsEntity[]> {
		if (!refundRequestIds.length) {
			return [];
		}
		return this.em.find(
			RefundRequestProductsEntity,
			{ refundRequestId: { $in: refundRequestIds } },
			{
				populate: ['product', 'product.brand'],
				orderBy: { id: 'asc' },
			},
		);
	}

	async create(accountId: number, input: RefundRequestCreateType): Promise<RefundRequestEntity> {
		const account = await this.em.findOne(
			AccountEntity,
			{ id: accountId },
			{ populate: ['clientAccount.client'] },
		);
		if (!account) {
			throw new ForbiddenException('Аккаунт не найден');
		}

		const clientId = account.clientAccount?.client?.id;
		if (!clientId) {
			throw new ForbiddenException('У аккаунта нет привязанного клиента');
		}

		const contractorCode1c = input.contractorCode1c?.trim();
		if (!contractorCode1c) {
			throw new BadRequestException('Не указан код контрагента');
		}

		const contractor = await this.em.findOne(ContractorEntity, {
			code1c: contractorCode1c,
			clientContractors: { client: { id: clientId } },
		});
		if (!contractor) {
			throw new ForbiddenException('Контрагент не принадлежит вашему клиенту');
		}

		const reason = await this.em.findOne(RefundRequestReasonEntity, { id: input.reasonId });
		if (!reason) {
			throw new BadRequestException(`Причина возврата с id ${input.reasonId} не найдена`);
		}
		const qualitySubtype = this.validateAndNormalizeQualitySubtype(input.reasonId, input.qualitySubtype);

		const status = await this.em.findOne(RefundRequestStatusEntity, {
			id: RefundRequestService.CREATED_STATUS_ID,
		});
		if (!status) {
			throw new BadRequestException('Статус заявки по умолчанию не найден');
		}

		const documentDate = this.parseDate(input.documentDate);
		if (!documentDate) {
			throw new BadRequestException('Некорректная дата документа');
		}

		const brandCode = input.brandCode?.trim();
		let brand: BrandEntity | null = null;
		if (brandCode) {
			brand = await this.em.findOne(BrandEntity, { code: brandCode });
			if (!brand) {
				brand = await this.em.findOne(BrandEntity, { name: brandCode });
			}
		}

		const refund = this.refundRequestRepository.create({
			contractor,
			customer: account,
			contactFullName: input.contactFullName?.trim() ?? '',
			contactFullNameRp: input.contactFullNameRp?.trim() || undefined,
			contactPosition: input.contactPosition?.trim() || undefined,
			contactPositionRp: input.contactPositionRp?.trim() || undefined,
			documentNumber: input.documentNumber?.trim() ?? '',
			documentDate,
			reason,
			qualitySubtype,
			status,
			dateCreate: new Date(),
			brand: brand ?? undefined,
		});
		this.em.persist(refund);

		for (const row of input.products ?? []) {
			if ((row.qtyReturn ?? 0) <= 0) {
				continue;
			}

			const article = row.article?.trim();
			if (!article) {
				throw new BadRequestException('Для позиции возврата требуется артикул');
			}

			const product = await this.em.findOne(ProductEntity, { oem: article });
			if (!product) {
				throw new BadRequestException(
					`Товар с артикулом "${article}" не найден. Укажите артикул из справочника.`,
				);
			}

			const refundProduct = this.em.create(RefundRequestProductsEntity, {
				refundRequest: refund,
				product,
				qty: row.qtyReturn ?? 0,
				nameFromDocument: row.name?.trim() ?? '',
				priceFromDocument: Number(row.price) || 0,
				gtd: row.gtd?.trim() || undefined,
			});
			this.em.persist(refundProduct);
		}

		await this.em.flush();
		await this.closeRecentRequests(refund, input.recentRequestIds ?? null);
		return refund;
	}

	async changeStatus(
		refundRequestId: RefundRequestId,
		statusId: number,
	): Promise<RefundRequestEntity> {
		const refund = await this.em.findOne(RefundRequestEntity, { id: refundRequestId } as any, {
			populate: ['status'],
		});
		if (!refund) {
			throw new BadRequestException('Заявка на возврат не найдена');
		}

		const status = await this.em.findOne(RefundRequestStatusEntity, { id: statusId });
		if (!status) {
			throw new BadRequestException(`Статус заявки с id ${statusId} не найден`);
		}

		refund.status = status;
		await this.em.flush();
		return refund;
	}

	async canClientCancel(refundRequestId: RefundRequestId): Promise<boolean> {
		const refund = await this.em.findOne(RefundRequestEntity, { id: refundRequestId } as any, {
			populate: ['status'],
		});
		if (!refund?.status?.id) {
			return false;
		}

		return !RefundRequestService.CLOSED_STATUS_IDS.includes(Number(refund.status.id));
	}

	private parseDate(value: string | number | undefined): Date | null {
		if (value === undefined || value === null) {
			return null;
		}

		const rawValue = String(value).trim();
		if (!rawValue) {
			return null;
		}

		const msJson = rawValue.match(/^\/Date\((-?\d+)\)\/$/);
		if (msJson) {
			const ts = Number(msJson[1]);
			if (!Number.isFinite(ts)) {
				return null;
			}
			const date = new Date(ts);
			return Number.isNaN(date.getTime()) ? null : date;
		}

		if (typeof value === 'number' || /^\d+$/.test(rawValue)) {
			const timestamp = Number(rawValue);
			if (!Number.isFinite(timestamp) || timestamp < 0) {
				return null;
			}

			const date = new Date(timestamp);
			return Number.isNaN(date.getTime()) ? null : date;
		}

		const isoDate = rawValue.split('T')[0];
		const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
		if (match) {
			const [, year, month, day] = match;
			const date = new Date(Number(year), Number(month) - 1, Number(day));
			return Number.isNaN(date.getTime()) ? null : date;
		}

		const date = new Date(rawValue);
		return Number.isNaN(date.getTime()) ? null : date;
	}

	private validateAndNormalizeQualitySubtype(
		reasonId: number,
		value: RefundRequestQualitySubtypeType | string | null | undefined,
	): RefundRequestQualitySubtypeType | null {
		if (reasonId !== RefundRequestService.QUALITY_REASON_ID) {
			return null;
		}

		if (!value) {
			throw new BadRequestException(
				'Для причины возврата "Качество" требуется указать подтип качества',
			);
		}
		const normalized = this.normalizeQualitySubtype(value);
		if (!normalized) {
			throw new BadRequestException('Передан некорректный подтип причины "Качество"');
		}

		return normalized;
	}

	private normalizeQualitySubtype(
		value: RefundRequestQualitySubtypeType | string,
	): RefundRequestQualitySubtypeType | null {
		const raw = String(value).trim();
		if (!raw) return null;

		const variants = new Set<string>([
			raw,
			raw.toLowerCase(),
			raw.toUpperCase(),
			raw.replace(/-/g, '_'),
			raw.replace(/-/g, '_').toLowerCase(),
			raw.replace(/-/g, '_').toUpperCase(),
		]);

		if (variants.has('before_installation') || variants.has('BEFORE_INSTALLATION')) {
			return 'before_installation';
		}
		if (variants.has('after_installation') || variants.has('AFTER_INSTALLATION')) {
			return 'after_installation';
		}
		return null;
	}

	private async closeRecentRequests(
		refund: RefundRequestEntity,
		recentRequestIds: RefundRequestId[] | null,
	): Promise<void> {
		if (!recentRequestIds?.length) {
			return;
		}

		const statusCancelled = await this.em.findOne(RefundRequestStatusEntity, {
			id: RefundRequestService.CANCELLED_STATUS_ID,
		});
		if (!statusCancelled) {
			throw new BadRequestException('Статус отмены заявки не найден');
		}

		const requestsToClose = await this.em.find(
			RefundRequestEntity,
			{
				id: { $in: recentRequestIds.filter(id => Number(id) !== Number(refund.id)) as any },
				documentNumber: refund.documentNumber,
				documentDate: refund.documentDate,
				status: { id: { $nin: RefundRequestService.CLOSED_STATUS_IDS } },
			},
			{ populate: ['status'] },
		);

		if (!requestsToClose.length) {
			return;
		}

		for (const previousRefund of requestsToClose) {
			previousRefund.status = statusCancelled;
		}

		await this.em.flush();
	}
}
