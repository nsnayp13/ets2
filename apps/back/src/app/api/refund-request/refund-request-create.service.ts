import { Injectable, BadRequestException, ForbiddenException } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/core';
import {
	RefundRequestEntity,
	RefundRequestProductsEntity,
	RefundRequestReasonEntity,
	RefundRequestStatusEntity,
	AccountEntity,
	ProductEntity,
	ClientEntity,
} from '@ets/service';
import type { GenerateRefundDocumentInput } from './model/generate-refund-document/generate-refund-document.input';
import { ClientDataLoader } from '../client/loaders/client.loader';
import { ContractorDataLoader } from '../contractor/loaders/contractor.loader';

@Injectable()
export class RefundRequestCreateService {
	constructor(
		private readonly em: EntityManager,
		private readonly clientDataLoader: ClientDataLoader,
		private readonly contractorDataLoader: ContractorDataLoader,
	) {}

	async create(
		accountId: number,
		formData: GenerateRefundDocumentInput,
		_returnLetterFileId: string,
		_otherAttachmentIds?: string[] | null,
	): Promise<RefundRequestEntity> {
		const account = await this.em.findOne(AccountEntity, { id: accountId });
		if (!account) {
			throw new ForbiddenException('Аккаунт не найден');
		}
		const client = await this.clientDataLoader.clientByAccount().load(accountId);
		if (!client?.id) {
			throw new ForbiddenException('У аккаунта нет привязанного клиента');
		}
		const contractors = await this.contractorDataLoader.contractorsByClient().load(client.id);
		const contractorCode = formData.contractor?.code1c ?? '';
		const contractor = contractors.find(c => (c.code1c ?? '') === contractorCode);
		if (!contractor) {
			throw new ForbiddenException('Контрагент не принадлежит вашему клиенту');
		}

		// Компанию берём через связь client → company (клиент аккаунта)
		const clientWithCompany = await this.em.findOne(ClientEntity, client.id, {
			populate: ['company'],
		});
		const company = clientWithCompany?.company ?? null;
		if (!company) {
			throw new BadRequestException(
				`У клиента не найдена компания. Обратитесь к администратору.`,
			);
		}

		const reason = await this.em.findOne(RefundRequestReasonEntity, { id: formData.reasonId });
		if (!reason) {
			throw new BadRequestException(`Причина возврата с id ${formData.reasonId} не найдена`);
		}

		const status = await this.em.findOne(RefundRequestStatusEntity, { id: 1 });
		if (!status) {
			throw new BadRequestException('Статус заявки по умолчанию не найден');
		}

		const documentDate = this.parseDate(formData.document?.documentDate);
		if (!documentDate) {
			throw new BadRequestException('Некорректная дата документа');
		}

		const refund = new RefundRequestEntity();
		refund.contractor = company;
		refund.customer = account;
		refund.contactFullName = formData.contact?.fullName ?? '';
		refund.contactFullNameRp = formData.contact?.fullNameRp ?? undefined;
		refund.contactPosition = formData.contact?.position ?? undefined;
		refund.contactPositionRp = formData.contact?.positionRp ?? undefined;
		refund.documentNumber = formData.document?.documentNumber ?? '';
		refund.documentDate = documentDate;
		refund.reason = reason;
		refund.status = status;
		refund.dateCreate = new Date();
		// brand оставляем null (formData.brand — строка, в entity BrandEntity)
		await this.em.persistAndFlush(refund);

		for (const p of formData.products ?? []) {
			if ((p.qtyReturn ?? 0) <= 0) continue;
			const article = (p.article ?? '').trim();
			const product = article ? await this.em.findOne(ProductEntity, { oem: article }) : null;
			if (!product) {
				throw new BadRequestException(
					`Товар с артикулом "${article}" не найден. Укажите артикул из справочника.`,
				);
			}
			const rp = new RefundRequestProductsEntity();
			rp.refundRequest = refund;
			rp.product = product;
			rp.qty = p.qtyReturn ?? 0;
			rp.nameFromDocument = p.name ?? '';
			rp.priceFromDocument = Number(p.price) || 0;
			rp.gtd = p.gtd ?? undefined;
			await this.em.persistAndFlush(rp);
		}

		return refund;
	}

	/** Поддерживает ISO (YYYY-MM-DD), timestamp в мс (число или строка). */
	private parseDate(value: string | number | undefined): Date | null {
		if (value === undefined || value === null) return null;
		const str = String(value).trim();
		if (!str) return null;
		if (typeof value === 'number' || /^\d+$/.test(str)) {
			const ms = Number(str);
			if (!Number.isFinite(ms) || ms < 0) return null;
			const d = new Date(ms);
			return isNaN(d.getTime()) ? null : d;
		}
		const iso = str.split('T')[0];
		const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
		if (match) {
			const [, y, m, d] = match;
			const date = new Date(Number(y), Number(m) - 1, Number(d));
			return isNaN(date.getTime()) ? null : date;
		}
		const d = new Date(str);
		return isNaN(d.getTime()) ? null : d;
	}
}
