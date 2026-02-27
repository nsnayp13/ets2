import { Resolver, Query, Mutation, Args, Context } from '@nestjs/graphql';
import { UseGuards, ForbiddenException, NotFoundException } from '@nestjs/common';
import { AccountEntity, RefundRequestService } from '@ets/service';
import { RefundRequestProductModel } from './model/refund-request-product.model';
import { ClientRefundRequestSummary } from './model/client-refund-request-summary.model';
import { AccountCtx } from '../../decorators/context.decorator';
import { AuthGuard } from '../../guards/auth.guard';
import { ClientDataLoader } from '../client/loaders/client.loader';
import { ContractorDataLoader } from '../contractor/loaders/contractor.loader';
import { Upd1cService } from './upd-1c.service';
import { RefundDocumentGenerateService } from './refund-document-generate.service';
import { RefundRequestCreateService } from './refund-request-create.service';
import { GenerateRefundDocumentInput } from './model/generate-refund-document/generate-refund-document.input';
import { GenerateRefundDocumentResult } from './model/generate-refund-document/generate-refund-document-result.model';
import { FindUpdsResponseType } from './model/find-upds/find-upds-response.model';
import { mapFindUpdsResponse } from './model/find-upds/find-upds.mapper';
import { CreateRefundRequestInput } from './model/create-refund-request/create-refund-request.input';
import { CreateRefundRequestResult } from './model/create-refund-request/create-refund-request-result.model';
import { RefundRequestProductLineOutput } from './model/refund-request-product-line.output';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { BULL_QUEUES, BITRIX_CHAT_JOBS } from '@ets/config';

@Resolver()
@UseGuards(AuthGuard)
export class RefundRequestResolver {
	constructor(
		private readonly refundRequestService: RefundRequestService,
		private readonly refundRequestCreateService: RefundRequestCreateService,
		private readonly clientDataLoader: ClientDataLoader,
		private readonly contractorDataLoader: ContractorDataLoader,
		private readonly upd1cService: Upd1cService,
		private readonly refundDocumentGenerateService: RefundDocumentGenerateService,
		@InjectQueue(BULL_QUEUES.BITRIX_CHAT) private readonly bitrixChatQueue: Queue,
	) {}

	@Query(() => [ClientRefundRequestSummary])
	async refundRequestsAccountCtx(
		@AccountCtx() account: AccountEntity,
	): Promise<ClientRefundRequestSummary[]> {
		const entities = await this.refundRequestService.getRefundRequestsByAccount(account.id);
		return entities.map(entity => ({
			id: entity.id,
			key: entity.uuid ?? String(entity.id),
			dateCreate: entity.dateCreate,
			documentNumber: entity.documentNumber,
			documentDate: entity.documentDate,
			statusId: entity.status.id,
			statusName: entity.status.name,
			reasonName: entity.reason.name,
			contractorTitle: entity.contractor?.name ?? null,
		}));
	}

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

	@Query(() => FindUpdsResponseType, {
		name: 'findUpds',
		description:
			'УПД и контакты по контрагенту (код 1С) и периоду. Для формы создания возврата. Контрагент должен относиться к клиенту текущего аккаунта.',
	})
	async findUpds(
		@AccountCtx() account: AccountEntity,
		@Args('contractorCode', { type: () => String }) contractorCode: string,
		@Args('dateBegin', { type: () => String }) dateBegin: string,
		@Args('dateEnd', { type: () => String }) dateEnd: string,
	): Promise<FindUpdsResponseType> {
		if (!account?.id) {
			throw new ForbiddenException('Требуется авторизация');
		}
		const client = await this.clientDataLoader.clientByAccount().load(account.id);
		if (!client?.id) {
			throw new ForbiddenException('У аккаунта нет привязанного клиента');
		}
		const contractors = await this.contractorDataLoader.contractorsByClient().load(client.id);
		const allowed = contractors.some(c => (c.code1c ?? '') === contractorCode);
		if (!allowed) {
			throw new ForbiddenException('Контрагент не принадлежит вашему клиенту');
		}
		const dateBeginDate = new Date(dateBegin);
		const dateEndDate = new Date(dateEnd);
		const raw = await this.upd1cService.findUpds(contractorCode, dateBeginDate, dateEndDate);
		return mapFindUpdsResponse(raw);
	}

	@Mutation(() => GenerateRefundDocumentResult, {
		name: 'generateRefundDocuments',
		description:
			'Генерация документов по данным формы возврата. Архив сохраняется в nus/refund/temp, возвращается URL для скачивания.',
	})
	async generateRefundDocuments(
		@AccountCtx() account: AccountEntity,
		@Args('input', { type: () => GenerateRefundDocumentInput })
		input: GenerateRefundDocumentInput,
		@Context() gqlContext?: { req?: { body?: { variables?: { input?: unknown } } } },
	): Promise<GenerateRefundDocumentResult> {
		if (!account?.id) {
			throw new ForbiddenException('Требуется авторизация');
		}
		// Nest/GraphQL не заполняет вложенные объекты @Args для этого input — берём payload из variables (типизация через приведение).
		const payload: GenerateRefundDocumentInput =
			(gqlContext?.req?.body?.variables?.input as GenerateRefundDocumentInput | undefined) ??
			input;

		const contractorCode = payload.contractor?.code1c;
		if (contractorCode) {
			const client = await this.clientDataLoader.clientByAccount().load(account.id);
			if (!client?.id) {
				throw new ForbiddenException('У аккаунта нет привязанного клиента');
			}
			const contractors = await this.contractorDataLoader
				.contractorsByClient()
				.load(client.id);
			const allowed = contractors.some(c => (c.code1c ?? '') === contractorCode);
			if (!allowed) {
				throw new ForbiddenException('Контрагент не принадлежит вашему клиенту');
			}
		}
		const token = await this.refundDocumentGenerateService.generate(payload);
		return {
			downloadUrl: `/refund/generated-documents/${token}`,
		};
	}

	@Mutation(() => CreateRefundRequestResult, {
		name: 'createRefundRequest',
		description:
			'Создание заявки на возврат. Сначала загрузите файлы через POST /refund/attachments/upload.',
	})
	async createRefundRequest(
		@AccountCtx() account: AccountEntity,
		@Args('input', { type: () => CreateRefundRequestInput })
		input: CreateRefundRequestInput,
		@Context() gqlContext?: { req?: { body?: { variables?: { input?: unknown } } } },
	): Promise<CreateRefundRequestResult> {
		if (!account?.id) {
			throw new ForbiddenException('Требуется авторизация');
		}
		const payload =
			(gqlContext?.req?.body?.variables?.input as CreateRefundRequestInput | undefined) ??
			input;
		const formData = payload.formData ?? input.formData;
		const refund = await this.refundRequestCreateService.create(
			account.id,
			formData,
			payload.returnLetterFileId,
			payload.otherAttachmentIds ?? null,
		);

		await this.bitrixChatQueue.add(BITRIX_CHAT_JOBS.CREATE_REFUND_DEAL_AND_CHAT, {
			refundRequestId: refund.id,
		});

		return {
			id: refund.id,
			uuid: refund.uuid ?? undefined,
			documentNumber: refund.documentNumber,
		};
	}

	@Query(() => ClientRefundRequestSummary, {
		name: 'refundRequest',
		nullable: true,
		description: 'Заявка на возврат по id (только своего аккаунта).',
	})
	async refundRequest(
		@AccountCtx() account: AccountEntity,
		@Args('id', { type: () => Number }) id: number,
	): Promise<ClientRefundRequestSummary | null> {
		if (!account?.id) return null;
		const entity = await this.refundRequestService.getById(id, account.id);
		if (!entity) return null;
		return this.toSummary(entity);
	}

	@Query(() => ClientRefundRequestSummary, {
		name: 'refundRequestByKey',
		nullable: true,
		description:
			'Заявка на возврат по key (uuid или id). Ссылки в интерфейсе должны вести по key.',
	})
	async refundRequestByKey(
		@AccountCtx() account: AccountEntity,
		@Args('key', { type: () => String }) key: string,
	): Promise<ClientRefundRequestSummary | null> {
		if (!account?.id) return null;
		const entity = await this.refundRequestService.getByKey(key, account.id);
		if (!entity) return null;
		return this.toSummary(entity);
	}

	@Query(() => [RefundRequestProductLineOutput], {
		name: 'refundRequestProducts',
		description: 'Товары заявки на возврат (позиции, заявленные к возврату).',
	})
	async refundRequestProducts(
		@AccountCtx() account: AccountEntity,
		@Args('refundRequestId', { type: () => Number }) refundRequestId: number,
	): Promise<RefundRequestProductLineOutput[]> {
		if (!account?.id) return [];
		const refund = await this.refundRequestService.getById(refundRequestId, account.id);
		if (!refund) return [];
		const rows = await this.refundRequestService.getProductsByRefundId(refund.id);
		return rows.map(rp => ({
			article: rp.product?.oem ?? null,
			name: rp.nameFromDocument ?? '',
			qty: rp.qty,
			price: rp.priceFromDocument,
			gtd: rp.gtd ?? null,
		}));
	}

	private toSummary(entity: {
		id: number;
		uuid?: string | null;
		dateCreate: Date;
		documentNumber: string;
		documentDate: Date;
		status: { id: number; name: string };
		reason: { name: string };
		contractor?: { name?: string | null } | null;
	}): ClientRefundRequestSummary {
		return {
			id: entity.id,
			key: entity.uuid ?? String(entity.id),
			dateCreate: entity.dateCreate,
			documentNumber: entity.documentNumber,
			documentDate: entity.documentDate,
			statusId: entity.status.id,
			statusName: entity.status.name,
			reasonName: entity.reason.name,
			contractorTitle: entity.contractor?.name ?? null,
		};
	}

	@Mutation(() => GenerateRefundDocumentResult, {
		name: 'generateRefundDocumentsByRequestId',
		description: 'Генерация документов по сохранённой заявке (для страницы заявки).',
	})
	async generateRefundDocumentsByRequestId(
		@AccountCtx() account: AccountEntity,
		@Args('refundRequestId', { type: () => Number }) refundRequestId: number,
	): Promise<GenerateRefundDocumentResult> {
		if (!account?.id) {
			throw new ForbiddenException('Требуется авторизация');
		}
		const refund = await this.refundRequestService.getById(refundRequestId, account.id);
		if (!refund) {
			throw new NotFoundException('Заявка не найдена');
		}
		const products = await this.refundRequestService.getProductsByRefundId(refund.id);
		const input = this.buildGenerateInputFromEntity(refund, products);
		const token = await this.refundDocumentGenerateService.generate(input);
		return { downloadUrl: `/refund/generated-documents/${token}` };
	}

	private buildGenerateInputFromEntity(
		refund: Awaited<ReturnType<RefundRequestService['getById']>>,
		products: Awaited<ReturnType<RefundRequestService['getProductsByRefundId']>>,
	): GenerateRefundDocumentInput {
		if (!refund) throw new Error('refund required');
		const documentDate =
			refund.documentDate instanceof Date
				? refund.documentDate.toISOString().slice(0, 10)
				: String(refund.documentDate ?? '');
		return {
			contractor: {
				title: refund.contractor?.name ?? undefined,
				code1c: refund.contractor?.code1c ?? undefined,
			},
			contact: {
				fullName: refund.contactFullName,
				fullNameRp: refund.contactFullNameRp ?? undefined,
				position: refund.contactPosition ?? undefined,
				positionRp: refund.contactPositionRp ?? undefined,
			},
			document: {
				documentNumber: refund.documentNumber,
				documentDate,
			},
			reasonId: refund.reason.id,
			brand: refund.brand?.code ?? undefined,
			products: (products ?? []).map(rp => ({
				article: rp.product?.oem ?? undefined,
				name: rp.nameFromDocument,
				qtyPurchased: rp.qty,
				qtyReturn: rp.qty,
				price: rp.priceFromDocument,
				gtd: rp.gtd ?? undefined,
			})),
		};
	}
}
