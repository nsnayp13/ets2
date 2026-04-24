import {
	Args,
	Context,
	Int,
	Mutation,
	Parent,
	Query,
	ResolveField,
	Resolver,
} from '@nestjs/graphql';
import { ForbiddenException, BadRequestException, Logger, UseGuards } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import {
	AccountEntity,
	BrandEntity,
	isRequisitePrivateIndividual,
	RefundRequestChatMessageService,
	RefundRequestCreateType,
	RealizationEntity,
	RefundRequestEntity,
	RefundRequestId,
	RefundRequestProductsEntity,
	RefundRequestReasonEntity,
	RefundRequestService,
	RefundRequestStatusEntity,
	UserEntity,
	Product1cEntity,
} from '@ets/service';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { BULL_QUEUES, BITRIX_CHAT_JOBS, ORDER_1C_JOBS, Bitrix24Config } from '@ets/config';
import { AccountCtx, UserCtx } from '../../decorators/context.decorator';
import { AuthGuard } from '../../guards/auth.guard';
import { ClientDataLoader } from '../client/loaders/client.loader';
import { ContractorDataLoader } from '../contractor/loaders/contractor.loader';
import { FKDataLoader } from '../loaders/universal.loader';
import { ContractorEntity } from '@ets/service';
import { ContractorOutput } from '../contractor/model/contractor.output';
import { ContractorOutputMapper } from '../contractor/mappers/contractor-output.mapper';
import { AccountOutput } from '../accounts/account.output';
import { AccountOutputMapper } from '../accounts/mappers/account-output.mapper';
import { UserOutput } from '../users/model/user.output';
import { UserOutputMapper } from '../users/mappers/user-output.mapper';
import { BrandOutput } from '../brand/brand.output';
import { BrandOutputMapper } from '../brand/brand-output.mapper';
import { Upd1cService } from './upd-1c.service';
import { RefundDocumentGenerateService } from './refund-document-generate.service';
import { RefundRequestGenerateDocumentInput } from './model/generate-refund-document/refund-request-generate-document.input';
import { RefundRequestGenerateDocumentOutput } from './model/generate-refund-document/refund-request-generate-document.output';
import { RefundRequestFindUpdsOutput } from './model/find-upds/refund-request-find-upds.output';
import { RefundRequestUpdDocumentOutput } from './model/find-upds/refund-request-upd-document.output';
import { mapFindUpdsResponse, type RawUpdProductItem } from './model/find-upds/find-upds.mapper';
import { RefundRequestCreateInput } from './model/create-refund-request/refund-request-create.input';
import { RefundRequestAttachmentRefInput } from './model/create-refund-request/refund-request-attachment-ref.input';
import { RefundRequestCreateOutput } from './model/create-refund-request/refund-request-create.output';
import { RefundRequestSubmitInput } from './model/create-refund-request/refund-request-submit.input';
import { RefundRequestOutput } from './model/refund-request.output';
import { RefundRequestRealizationOutput } from './model/refund-request-realization.output';
import { RefundRequestFilterInput } from './model/refund-request-filter.input';
import { RefundRequestOutputMapper } from './mappers/refund-request-output.mapper';
import { RefundRequestStatusOutput } from './model/refund-request-status.output';
import { RefundRequestReasonOutput } from './model/refund-request-reason.output';
import { RefundRequestProductsDataLoader } from './loaders/refund-request-products.loader';
import { RefundRequestChatUnreadDataLoader } from './loaders/refund-request-chat-unread.loader';
import { RefundRequestProductOutput } from './model/refund-request-product.output';
import { RefundRequestProductOutputMapper } from './mappers/refund-request-product-output.mapper';
import { RefundRequestIdScalar } from './refund-request-id.scalar';
import { RefundAttachmentUploadService } from './refund-attachment-upload.service';
import { RefundRequestNotificationService } from './refund-request-notification.service';
import { RealizationByIdDataLoader } from '../realization/loaders/realization-by-id.loader';

/**
 * Резолвер заявок на возврат — по тем же принципам, что {@link ClientResolver}:
 * в Output только скаляры/FK; связи через {@link FKDataLoader} и мапперы в *Output.
 */
@Resolver(() => RefundRequestOutput)
@UseGuards(AuthGuard)
export class RefundRequestResolver {
	private readonly logger = new Logger(RefundRequestResolver.name);

	constructor(
		private readonly em: EntityManager,
		private readonly refundRequestService: RefundRequestService,
		private readonly refundRequestOutputMapper: RefundRequestOutputMapper,
		private readonly refundRequestProductOutputMapper: RefundRequestProductOutputMapper,
		private readonly refundRequestProductsDataLoader: RefundRequestProductsDataLoader,
		private readonly refundRequestChatUnreadDataLoader: RefundRequestChatUnreadDataLoader,
		private readonly refundRequestChatMessageService: RefundRequestChatMessageService,
		private readonly clientDataLoader: ClientDataLoader,
		private readonly contractorDataLoader: ContractorDataLoader,
		private readonly fkDataLoader: FKDataLoader,
		private readonly realizationByIdDataLoader: RealizationByIdDataLoader,
		private readonly contractorOutputMapper: ContractorOutputMapper,
		private readonly accountOutputMapper: AccountOutputMapper,
		private readonly userOutputMapper: UserOutputMapper,
		private readonly brandOutputMapper: BrandOutputMapper,
		private readonly upd1cService: Upd1cService,
		private readonly refundDocumentGenerateService: RefundDocumentGenerateService,
		private readonly refundAttachmentUploadService: RefundAttachmentUploadService,
		private readonly refundRequestNotificationService: RefundRequestNotificationService,
		private readonly bitrix24Config: Bitrix24Config,
		@InjectQueue(BULL_QUEUES.ORDERS_1C) private readonly orders1cQueue: Queue,
		@InjectQueue(BULL_QUEUES.BITRIX_CHAT) private readonly bitrixChatQueue: Queue,
	) {}

	@Query(() => [RefundRequestOutput], {
		name: 'refundRequests',
		description: 'Список заявок на возврат с единым typed filter.',
	})
	async refundRequests(
		@AccountCtx() account: AccountEntity,
		@UserCtx() user: UserEntity | null,
		@Args('filter', { type: () => RefundRequestFilterInput, nullable: true })
		filter?: RefundRequestFilterInput,
	): Promise<RefundRequestOutput[]> {
		const entities = await this.refundRequestService.filter(
			this.buildRefundRequestListFilter(account, user, filter),
		);
		return entities.map(entity => this.refundRequestOutputMapper.entityToOutput(entity));
	}

	@Query(() => RefundRequestOutput, {
		name: 'refundRequest',
		nullable: true,
		description: 'Одна заявка на возврат по id или uuid.',
	})
	async refundRequest(
		@AccountCtx() account: AccountEntity,
		@UserCtx() user: UserEntity | null,
		@Args('id', { type: () => RefundRequestIdScalar, nullable: true }) id?: RefundRequestId,
		@Args('uuid', { type: () => String, nullable: true }) uuid?: string,
	): Promise<RefundRequestOutput | null> {
		if (!id && !uuid?.trim()) {
			throw new BadRequestException('Нужно передать id или uuid');
		}

		const entity = (
			await this.refundRequestService.filter(
				this.buildRefundRequestAccessFilter(account, user, id, uuid),
			)
		)[0];
		return entity ? this.refundRequestOutputMapper.entityToOutput(entity) : null;
	}

	@Query(() => [RefundRequestStatusOutput], {
		name: 'refundRequestStatuses',
		description: 'Справочник статусов заявок на возврат.',
	})
	async refundRequestStatuses(): Promise<RefundRequestStatusOutput[]> {
		const statuses = await this.refundRequestService.getStatuses();
		return statuses.map(status => ({
			id: status.id,
			name: status.name,
		}));
	}

	@Query(() => RefundRequestFindUpdsOutput, {
		name: 'findUpds',
		description:
			'УПД и контакты по контрагенту (код 1С) и периоду. Для формы создания возврата. Контрагент должен относиться к клиенту текущего аккаунта.',
	})
	async findUpds(
		@AccountCtx() account: AccountEntity,
		@Args('contractorCode', { type: () => String }) contractorCode: string,
		@Args('dateBegin', { type: () => String }) dateBegin: string,
		@Args('dateEnd', { type: () => String }) dateEnd: string,
	): Promise<RefundRequestFindUpdsOutput> {
		await this.assertContractorAccess(account, contractorCode);
		const raw = await this.upd1cService.findUpds(
			contractorCode,
			new Date(dateBegin),
			new Date(dateEnd),
		);
		return mapFindUpdsResponse(raw);
	}

	@Query(() => RefundRequestUpdDocumentOutput, {
		name: 'findUpdDocumentByOnecId',
		nullable: true,
		description:
			'Детали документа возврата (товары/ГТД) из OData 1С по Ref_Key (guid) и коду контрагента.',
	})
	async findUpdDocumentByOnecId(
		@AccountCtx() account: AccountEntity,
		@Args('contractorCode', { type: () => String }) contractorCode: string,
		@Args('onecId', { type: () => String }) onecId: string,
	): Promise<RefundRequestUpdDocumentOutput | null> {
		await this.assertContractorAccess(account, contractorCode);
		const raw = await this.upd1cService.findUpdDocumentByOnecId(contractorCode, onecId);
		if (!raw) {
			return null;
		}
		const doc =
			mapFindUpdsResponse({ УПД: [raw], Контакты: { Список: [] } }).updDocuments[0] ?? null;
		const list = doc?.products?.list;
		if (doc && list?.length) {
			await this.upd1cService.enrichUpdProductsWithEtsIds(list);
		}
		return doc;
	}

	@Mutation(() => RefundRequestGenerateDocumentOutput, {
		name: 'generateRefundDocuments',
		description:
			'Генерация документов по данным формы возврата. Архив сохраняется в nus/refund/temp, возвращается URL для скачивания.',
	})
	async generateRefundDocuments(
		@AccountCtx() account: AccountEntity,
		@Args('input', { type: () => RefundRequestGenerateDocumentInput })
		input: RefundRequestGenerateDocumentInput,
		@Context() gqlContext?: { req?: { body?: { variables?: { input?: unknown } } } },
	): Promise<RefundRequestGenerateDocumentOutput> {
		if (!account?.id) {
			throw new ForbiddenException('Требуется авторизация');
		}

		const payload: RefundRequestGenerateDocumentInput =
			(gqlContext?.req?.body?.variables?.input as
				| RefundRequestGenerateDocumentInput
				| undefined) ?? input;
		if (payload.contractor?.code1c) {
			await this.assertContractorAccess(account, payload.contractor.code1c);
		}

		const token = await this.refundDocumentGenerateService.generate(payload);
		return { downloadUrl: `/refund/generated-documents/${token}` };
	}

	@Mutation(() => RefundRequestCreateOutput, {
		name: 'createRefundRequest',
		description:
			'Создание черновика заявки на возврат без обязательной загрузки файлов и без initial chat messages.',
	})
	async createRefundRequest(
		@AccountCtx() account: AccountEntity,
		@Args('input', { type: () => RefundRequestCreateInput })
		input: RefundRequestCreateInput,
		@Context() gqlContext?: { req?: { body?: { variables?: { input?: unknown } } } },
	): Promise<RefundRequestCreateOutput> {
		if (!account?.id) {
			throw new ForbiddenException('Требуется авторизация');
		}

		const payload =
			(gqlContext?.req?.body?.variables?.input as RefundRequestCreateInput | undefined) ??
			input;
		const refund = await this.refundRequestService.create(
			account.id,
			this.mapCreateRefundRequestInput(payload),
			{ lifecycle: 'draft', runPostSubmitSideEffects: false },
		);
		const refundId = Number(refund.id);

		return {
			id: refundId,
			uuid: refund.uuid ?? undefined,
			documentNumber: refund.documentNumber,
			statusId: RefundRequestService.DRAFT_STATUS_ID,
			isDraft: true,
		};
	}

	@Mutation(() => RefundRequestOutput, {
		name: 'submitRefundRequest',
		description:
			'Отправка черновика на рассмотрение: проверка вложений, публикация в чат, смена статуса. Доступно аккаунту-владельцу заявки (в т.ч. при выборе аккаунта клиента в запросе).',
	})
	async submitRefundRequest(
		@AccountCtx() account: AccountEntity,
		@Args('input', { type: () => RefundRequestSubmitInput })
		input: RefundRequestSubmitInput,
	): Promise<RefundRequestOutput> {
		if (!account?.id) {
			throw new ForbiddenException('Требуется авторизация');
		}

		const refund = (
			await this.refundRequestService.filter(
				this.buildRefundRequestAccessFilter(account, null, input.refundRequestId),
			)
		)[0];
		if (!refund) {
			throw new ForbiddenException('Нет доступа к заявке или заявка не найдена');
		}
		if (!RefundRequestService.isDraftStatusId(refund.status?.id)) {
			throw new BadRequestException('На рассмотрение можно отправить только черновик');
		}

		this.validateDraftSubmitAttachments(input, refund);

		const updated = await this.refundRequestService.changeStatus(
			input.refundRequestId,
			RefundRequestService.SUBMITTED_STATUS_ID,
		);
		await this.refundRequestService.runPostSubmitSideEffects(
			updated.id,
			input.recentRequestIds ?? null,
		);

		const initialMessageIds = await this.createInitialChatMessages(
			account.id,
			input,
			updated.id,
		);
		if (this.bitrix24Config.refundIntegrationEnabled) {
			await this.bitrixChatQueue.add(BITRIX_CHAT_JOBS.CREATE_REFUND_DEAL_AND_CHAT, {
				refundRequestId: Number(updated.id),
				initialMessageIds,
			});
		}
		await this.refundRequestNotificationService.notifyNewRefundRequest(updated.id);

		return this.refundRequestOutputMapper.entityToOutput(updated);
	}

	@Mutation(() => RefundRequestGenerateDocumentOutput, {
		name: 'generateRefundDocumentsByRequestId',
		description: 'Генерация документов по сохранённой заявке.',
	})
	async generateRefundDocumentsByRequestId(
		@AccountCtx() account: AccountEntity,
		@UserCtx() user: UserEntity | null,
		@Args('refundRequestId', { type: () => RefundRequestIdScalar })
		refundRequestId: RefundRequestId,
	): Promise<RefundRequestGenerateDocumentOutput> {
		const refund = (
			await this.refundRequestService.filter(
				this.buildRefundRequestAccessFilter(account, user, refundRequestId),
			)
		)[0];
		if (!refund) {
			throw new ForbiddenException('Нет доступа к заявке или заявка не найдена');
		}

		const products = await this.refundRequestService.getProductsWithProductByRefundRequestIds([
			refund.id,
		]);
		const token = await this.refundDocumentGenerateService.generate(
			await this.buildGenerateInputFromEntity(refund, products),
		);
		return { downloadUrl: `/refund/generated-documents/${token}` };
	}

	@Mutation(() => RefundRequestOutput, {
		name: 'cancelRefundRequest',
		description:
			'Отмена заявки аккаунтом-владельцем (в т.ч. при выборе аккаунта клиента в запросе), если статус допускает отмену.',
	})
	async cancelRefundRequest(
		@AccountCtx() account: AccountEntity,
		@Args('refundRequestId', { type: () => RefundRequestIdScalar })
		refundRequestId: RefundRequestId,
	): Promise<RefundRequestOutput> {
		const refund = (
			await this.refundRequestService.filter(
				this.buildRefundRequestAccessFilter(account, null, refundRequestId),
			)
		)[0];
		if (!refund) {
			throw new ForbiddenException('Нет доступа к заявке или заявка не найдена');
		}

		if (!(await this.refundRequestService.canClientCancel(refundRequestId))) {
			throw new BadRequestException('Заявку в текущем статусе нельзя отменить');
		}

		const updated = await this.refundRequestService.changeStatus(refundRequestId, 3);
		await this.refundRequestNotificationService.notifyStatusChanged(updated.id);
		await this.recordRefundStatusChangeInChat({
			refundRequestId,
			refund: updated,
			userType: 'customer',
			userId: account.id,
		});
		await this.enqueueRefundOnecCreateIfNeeded(updated.id, updated.status?.id);
		return this.refundRequestOutputMapper.entityToOutput(updated);
	}

	@Mutation(() => RefundRequestOutput, {
		name: 'changeRefundRequestStatus',
		description: 'Смена статуса заявки менеджером.',
	})
	async changeRefundRequestStatus(
		@AccountCtx() account: AccountEntity,
		@UserCtx() user: UserEntity | null,
		@Args('refundRequestId', { type: () => RefundRequestIdScalar })
		refundRequestId: RefundRequestId,
		@Args('statusId', { type: () => Int }) statusId: number,
		@Args('deliverToWarehouse', { type: () => Boolean, nullable: true })
		deliverToWarehouse?: boolean | null,
	): Promise<RefundRequestOutput> {
		if (!user?.id) {
			throw new ForbiddenException('Смена статуса доступна только менеджеру');
		}

		const refund = (
			await this.refundRequestService.filter(
				this.buildRefundRequestAccessFilter(account, user, refundRequestId),
			)
		)[0];
		if (!refund) {
			throw new ForbiddenException('Заявка на возврат не найдена или доступ запрещён');
		}

		const prevStatusId = refund.status?.id != null ? Number(refund.status.id) : null;
		const updated = await this.refundRequestService.changeStatus(refundRequestId, statusId, {
			deliverToWarehouse,
		});
		await this.refundRequestNotificationService.notifyStatusChanged(updated.id);
		if (prevStatusId !== Number(updated.status?.id)) {
			await this.recordRefundStatusChangeInChat({
				refundRequestId,
				refund: updated,
				userType: 'manager',
				userId: user.id,
			});
		}
		await this.enqueueRefundOnecCreateIfNeeded(updated.id, updated.status?.id);
		return this.refundRequestOutputMapper.entityToOutput(updated);
	}

	/**
	 * GUID реализации в 1С: как в маппере (`realization.onec_id`), но с тем же надёжным путём,
	 * что и {@link realizationAuthor} — через {@link RealizationByIdDataLoader}, если скаляр с маппера пустой.
	 */
	@ResolveField(() => String, { nullable: true })
	async realizationOnecId(@Parent() refundRequest: RefundRequestOutput): Promise<string | null> {
		const fromMapper = refundRequest.realizationOnecId?.trim();
		if (fromMapper) {
			return fromMapper;
		}
		const rid = refundRequest.realizationId;
		if (rid == null || !Number.isFinite(Number(rid))) {
			return null;
		}
		const entity = await this.realizationByIdDataLoader.byId().load(Number(rid));
		return entity?.onecId?.trim() ?? null;
	}

	@ResolveField(() => RefundRequestRealizationOutput, { nullable: true })
	async realization(
		@Parent() refundRequest: RefundRequestOutput,
	): Promise<RefundRequestRealizationOutput | null> {
		const rid = refundRequest.realizationId;
		if (rid == null || !Number.isFinite(Number(rid))) {
			return null;
		}
		const entity = await this.realizationByIdDataLoader.byId().load(Number(rid));
		if (!entity) {
			return null;
		}
		return { id: Number(entity.id) };
	}

	@ResolveField(() => UserOutput, { nullable: true })
	async realizationAuthor(
		@Parent() refundRequest: RefundRequestOutput,
		@UserCtx() user: UserEntity | null,
	): Promise<UserOutput | null> {
		if (!user?.id) {
			return null;
		}
		const realizationId = refundRequest.realizationId;
		if (realizationId == null || !Number.isFinite(Number(realizationId))) {
			return null;
		}
		const realizationEntity = await this.realizationByIdDataLoader
			.byId()
			.load(Number(realizationId));
		if (!realizationEntity) {
			return null;
		}
		const authorRef = realizationEntity.author;
		if (authorRef == null) {
			return null;
		}
		const authorId =
			typeof authorRef === 'object' && authorRef !== null && 'id' in authorRef
				? Number((authorRef as UserEntity).id)
				: null;
		if (authorId == null || !Number.isFinite(authorId)) {
			return null;
		}
		const authorUser = await this.fkDataLoader.create(UserEntity).load(authorId);
		return authorUser ? this.userOutputMapper.entityToOutput(authorUser) : null;
	}

	@ResolveField(() => ContractorOutput, { nullable: true })
	async contractor(
		@Parent() refundRequest: RefundRequestOutput,
	): Promise<ContractorOutput | null> {
		const contractorId = refundRequest.contractorId;
		if (!contractorId) {
			return null;
		}

		const entity = await this.fkDataLoader.create(ContractorEntity).load(contractorId);
		return entity ? this.contractorOutputMapper.entityToOutput(entity) : null;
	}

	@ResolveField(() => AccountOutput, { nullable: true })
	async customer(@Parent() refundRequest: RefundRequestOutput): Promise<AccountOutput | null> {
		return this.resolveAccount(refundRequest.customerId);
	}

	@ResolveField(() => AccountOutput, { nullable: true, name: 'account' })
	async account(@Parent() refundRequest: RefundRequestOutput): Promise<AccountOutput | null> {
		return this.resolveAccount(refundRequest.customerId);
	}

	@ResolveField(() => BrandOutput, { nullable: true })
	async brand(@Parent() refundRequest: RefundRequestOutput): Promise<BrandOutput | null> {
		const brandId = refundRequest.brandId;
		if (!brandId) {
			return null;
		}

		const entity = await this.fkDataLoader.create(BrandEntity).load(brandId);
		return entity ? this.brandOutputMapper.entityToOutput(entity) : null;
	}

	@ResolveField(() => RefundRequestStatusOutput, { nullable: true })
	async status(
		@Parent() refundRequest: RefundRequestOutput,
	): Promise<RefundRequestStatusOutput | null> {
		const statusId = refundRequest.statusId;
		if (!statusId) {
			return null;
		}

		const entity = await this.fkDataLoader.create(RefundRequestStatusEntity).load(statusId);
		if (!entity) {
			return null;
		}

		return {
			id: entity.id,
			name: entity.name,
		};
	}

	@ResolveField(() => RefundRequestReasonOutput, { nullable: true })
	async reason(
		@Parent() refundRequest: RefundRequestOutput,
	): Promise<RefundRequestReasonOutput | null> {
		const reasonId = refundRequest.reasonId;
		if (!reasonId) {
			return null;
		}

		const entity = await this.fkDataLoader.create(RefundRequestReasonEntity).load(reasonId);
		if (!entity) {
			return null;
		}

		return {
			id: entity.id,
			name: entity.name,
		};
	}

	@ResolveField(() => UserOutput, { nullable: true })
	async responsible(@Parent() refundRequest: RefundRequestOutput): Promise<UserOutput | null> {
		const responsible = await this.refundRequestService.getResponsibleForRefund({
			customerId: refundRequest.customerId,
			reasonId: refundRequest.reasonId,
			brandId: refundRequest.brandId,
		});
		return responsible ? this.userOutputMapper.entityToOutput(responsible) : null;
	}

	@ResolveField(() => Boolean)
	async hasUnreadCustomerChat(@Parent() refundRequest: RefundRequestOutput): Promise<boolean> {
		return this.refundRequestChatUnreadDataLoader
			.unreadCustomerFlagByRefundRequest()
			.load(refundRequest.id);
	}

	@ResolveField(() => Number)
	async qty(@Parent() refundRequest: RefundRequestOutput): Promise<number> {
		const aggregate = await this.refundRequestProductsDataLoader
			.aggregateByRefundRequest()
			.load(refundRequest.id);
		return aggregate.qty;
	}

	@ResolveField(() => Number)
	async sumTotal(@Parent() refundRequest: RefundRequestOutput): Promise<number> {
		const aggregate = await this.refundRequestProductsDataLoader
			.aggregateByRefundRequest()
			.load(refundRequest.id);
		return aggregate.sumTotal;
	}

	@ResolveField(() => [RefundRequestProductOutput], { nullable: true })
	async products(
		@Parent() refundRequest: RefundRequestOutput,
	): Promise<RefundRequestProductOutput[]> {
		const rows = await this.refundRequestProductsDataLoader
			.productsByRefundRequest()
			.load(refundRequest.id);
		this.logger.log(
			`refundRequest.products refundRequestId=${refundRequest.id} rows=${rows.length} rowIds=${rows.map(row => row.id).join(',')} rowRefundRequestIds=${rows.map(row => row.refundRequestId).join(',')}`,
		);
		return rows.map(row => this.refundRequestProductOutputMapper.entityToOutput(row));
	}

	private async resolveAccount(accountId?: number | null): Promise<AccountOutput | null> {
		if (!accountId) {
			return null;
		}

		const entity = await this.fkDataLoader.create(AccountEntity).load(accountId);
		return entity ? this.accountOutputMapper.entityToOutput(entity) : null;
	}

	private buildRefundRequestListFilter(
		account: AccountEntity,
		user: UserEntity | null,
		filter?: RefundRequestFilterInput,
	): RefundRequestFilterInput {
		const baseFilter: RefundRequestFilterInput = filter ? { ...filter } : {};

		if (baseFilter.isMy) {
			if (!account?.id) {
				throw new ForbiddenException('Требуется авторизация');
			}

			return {
				...baseFilter,
				customerIds: [account.id],
			};
		}

		if (user?.id) {
			baseFilter.excludeStatusIds = [
				...(baseFilter.excludeStatusIds ?? []),
				...RefundRequestService.BACKOFFICE_HIDDEN_STATUS_IDS,
			].filter((statusId, index, list) => list.indexOf(statusId) === index);
			return baseFilter;
		}

		if (!account?.id) {
			throw new ForbiddenException('Требуется авторизация');
		}

		return {
			...baseFilter,
			customerIds: [account.id],
		};
	}

	private buildRefundRequestAccessFilter(
		account: AccountEntity,
		user: UserEntity | null,
		id?: RefundRequestId,
		uuid?: string,
	): RefundRequestFilterInput {
		const filter: RefundRequestFilterInput = {};

		if (id != null) {
			filter.ids = [id];
		}
		if (uuid?.trim()) {
			filter.uuid = uuid.trim();
		}

		if (!user?.id) {
			if (!account?.id) {
				throw new ForbiddenException('Требуется авторизация');
			}
			filter.customerIds = [account.id];
		}

		return filter;
	}

	private async assertContractorAccess(
		account: AccountEntity,
		contractorCode: string,
	): Promise<void> {
		if (!account?.id) {
			throw new ForbiddenException('Требуется авторизация');
		}

		const client = await this.clientDataLoader.clientByAccount().load(account.id);
		if (!client?.id) {
			throw new ForbiddenException('У аккаунта нет привязанного клиента');
		}

		const contractors = await this.contractorDataLoader.contractorsByClient().load(client.id);
		const allowed = contractors.some(
			contractor =>
				!isRequisitePrivateIndividual(contractor.type) &&
				(contractor.code1c ?? '') === contractorCode,
		);
		if (!allowed) {
			throw new ForbiddenException('Контрагент не принадлежит вашему клиенту');
		}
	}

	private mapCreateRefundRequestInput(input: RefundRequestCreateInput): RefundRequestCreateType {
		return {
			contractorCode1c: input.formData.contractor?.code1c ?? null,
			realizationId: input.formData.document?.realizationId ?? null,
			contactFullName: input.formData.contact?.fullName ?? null,
			contactFullNameRp: input.formData.contact?.fullNameRp ?? null,
			contactPosition: input.formData.contact?.position ?? null,
			contactPositionRp: input.formData.contact?.positionRp ?? null,
			documentNumber: input.formData.document?.documentNumber ?? '',
			documentDate: input.formData.document?.documentDate ?? '',
			reasonId: input.formData.reasonId,
			qualitySubtype: input.formData.qualitySubtype ?? null,
			brandId: input.formData.brandId ?? null,
			products: (input.formData.products ?? []).map(p => ({
				article: p.article ?? null,
				nomenclatureCode: p.nomenclatureCode ?? null,
				productId: p.productId ?? null,
				brandId: p.brandId ?? null,
				name: p.name ?? null,
				qtyPurchased: p.qtyPurchased ?? null,
				qtyReturn: p.qtyReturn,
				price: p.price ?? null,
				gtd: p.gtd ?? null,
			})),
			recentRequestIds: input.recentRequestIds ?? null,
		};
	}

	private validateDraftSubmitAttachments(
		input: RefundRequestSubmitInput,
		refund: RefundRequestEntity,
	): void {
		if (!input.returnLetterAttachment?.id?.trim()) {
			throw new BadRequestException(
				'Для отправки заявки на рассмотрение нужно приложить письмо на возврат',
			);
		}

		const qualityAttachments = input.qualityAttachments;
		const reasonId = refund.reason?.id != null ? Number(refund.reason.id) : null;
		if (reasonId !== 2) {
			return;
		}

		if (refund.qualitySubtype === 'before_installation') {
			if (!this.hasAttachmentRefs(qualityAttachments?.beforeInstallationPackagePhoto)) {
				throw new BadRequestException(
					'Для возврата по качеству до установки нужно приложить фото упаковки детали с этикеткой',
				);
			}
			if (!this.hasAttachmentRefs(qualityAttachments?.beforeInstallationArticlePhoto)) {
				throw new BadRequestException(
					'Для возврата по качеству до установки нужно приложить фото детали с нанесенным артикулом',
				);
			}
			if (!this.hasAttachmentRefs(qualityAttachments?.beforeInstallationDamagePhotos)) {
				throw new BadRequestException(
					'Для возврата по качеству до установки нужно приложить фото повреждений детали',
				);
			}
		}

		if (
			refund.qualitySubtype === 'after_installation' &&
			!this.hasAttachmentRefs(qualityAttachments?.afterInstallationDamagePhotos)
		) {
			throw new BadRequestException(
				'Для возврата по качеству после установки нужно приложить фото повреждений',
			);
		}
	}

	private hasAttachmentRefs(refs?: RefundRequestAttachmentRefInput[] | null): boolean {
		return (refs ?? []).some(ref => Boolean(ref?.id?.trim()));
	}

	private async createInitialChatMessages(
		accountId: number,
		input: RefundRequestSubmitInput,
		refundRequestId: RefundRequestId,
	): Promise<number[]> {
		const messageIds: number[] = [];
		const returnLetterRef = input.returnLetterAttachment;
		if (!returnLetterRef?.id?.trim()) {
			return messageIds;
		}
		const returnLetterAttachments =
			await this.refundAttachmentUploadService.materializeToFileEntities([
				{
					id: returnLetterRef.id,
					fileName: returnLetterRef.fileName ?? 'Письмо на возврат',
				},
			]);
		const returnLetter = returnLetterAttachments[0];
		if (returnLetter?.id) {
			const message = await this.refundRequestChatMessageService.sendMessage({
				refundRequestId,
				text: 'Письмо на возврат',
				userType: 'customer',
				userId: accountId,
				fileIds: [returnLetter.id],
			});
			messageIds.push(message.id);
		}

		const otherFiles = await this.refundAttachmentUploadService.materializeToFileEntities(
			this.getOtherAttachmentRefs(input),
		);
		if (otherFiles.length > 0) {
			const message = await this.refundRequestChatMessageService.sendMessage({
				refundRequestId,
				text: otherFiles.length === 1 ? 'Приложение' : 'Приложения',
				userType: 'customer',
				userId: accountId,
				fileIds: otherFiles.map(file => file.id),
			});
			messageIds.push(message.id);
		}

		const qualityAttachmentGroups: Array<{
			text: string;
			refs: RefundRequestAttachmentRefInput[];
		}> = [
			{
				text: 'Фото упаковки детали с этикеткой',
				refs: input.qualityAttachments?.beforeInstallationPackagePhoto ?? [],
			},
			{
				text: 'Фото детали с нанесенным на нее артикулом',
				refs: input.qualityAttachments?.beforeInstallationArticlePhoto ?? [],
			},
			{
				text: 'Фото повреждений детали',
				refs: input.qualityAttachments?.beforeInstallationDamagePhotos ?? [],
			},
			{
				text: 'Фото VIN автомобиля',
				refs: input.qualityAttachments?.afterInstallationVinPhoto ?? [],
			},
			{
				text: 'Фото пробега автомобиля',
				refs: input.qualityAttachments?.afterInstallationMileagePhoto ?? [],
			},
			{
				text: 'Заключение СТО о неисправности',
				refs: input.qualityAttachments?.afterInstallationStoConclusion ?? [],
			},
			{
				text: 'Заказ-наряд на установку',
				refs: input.qualityAttachments?.afterInstallationOrderNarad ?? [],
			},
			{
				text: 'Фото повреждений',
				refs: input.qualityAttachments?.afterInstallationDamagePhotos ?? [],
			},
			{
				text: 'Фото повреждений сопряженных компонентов',
				refs: input.qualityAttachments?.afterInstallationRelatedComponentPhotos ?? [],
			},
		];

		for (const group of qualityAttachmentGroups) {
			if (!group.refs.length) {
				continue;
			}
			const files = await this.refundAttachmentUploadService.materializeToFileEntities(
				group.refs,
			);
			if (!files.length) {
				continue;
			}
			const message = await this.refundRequestChatMessageService.sendMessage({
				refundRequestId,
				text: group.text,
				userType: 'customer',
				userId: accountId,
				fileIds: files.map(file => file.id),
			});
			messageIds.push(message.id);
		}

		return messageIds;
	}

	private buildRefundStatusChangeChatText(refund: RefundRequestEntity): string {
		const statusName = refund.status?.name?.trim() || `№${String(refund.status?.id ?? '')}`;
		// deliverToWarehouse — внутренний признак, в чат с клиентом не выносим
		return `Статус обращения изменён на «${statusName}».`;
	}

	private async recordRefundStatusChangeInChat(params: {
		refundRequestId: RefundRequestId;
		refund: RefundRequestEntity;
		userType: 'customer' | 'manager';
		userId: number;
	}): Promise<void> {
		const text = this.buildRefundStatusChangeChatText(params.refund);
		const message = await this.refundRequestChatMessageService.sendMessage({
			refundRequestId: params.refundRequestId,
			text,
			userType: params.userType,
			userId: params.userId,
		});
		if (this.bitrix24Config.refundIntegrationEnabled) {
			await this.bitrixChatQueue.add(BITRIX_CHAT_JOBS.SEND_MESSAGE_TO_BITRIX, {
				messageId: message.id,
				refundRequestId: params.refundRequestId,
			});
		}
	}

	private getOtherAttachmentRefs(
		input: RefundRequestSubmitInput,
	): RefundRequestAttachmentRefInput[] {
		return input.otherAttachments ?? [];
	}

	private async enqueueRefundOnecCreateIfNeeded(
		refundRequestId: RefundRequestId,
		statusId?: number | null,
	): Promise<void> {
		const normalizedRefundRequestId = Number(refundRequestId);
		if (
			statusId == null ||
			!RefundRequestService.ONE_C_CREATE_STATUS_IDS.includes(Number(statusId))
		) {
			return;
		}

		await this.orders1cQueue.add(
			ORDER_1C_JOBS.ORDER_1C_REFUND_CREATE,
			{ id: normalizedRefundRequestId },
			{
				jobId: `refund-1c-${normalizedRefundRequestId}`,
				attempts: 3,
				backoff: { type: 'exponential', delay: 5000 },
			},
		);
	}

	/** YYYY-MM-DD по календарным компонентам локальной зоны процесса (как дата на бланке УПД). */
	private static formatRefundDocumentYmdLocal(d: Date): string {
		if (Number.isNaN(d.getTime())) {
			return '';
		}
		const y = d.getFullYear();
		const m = String(d.getMonth() + 1).padStart(2, '0');
		const day = String(d.getDate()).padStart(2, '0');
		return `${y}-${m}-${day}`;
	}

	private async buildGenerateInputFromEntity(
		refund: RefundRequestEntity,
		products: RefundRequestProductsEntity[],
	): Promise<RefundRequestGenerateDocumentInput> {
		await this.em.populate(refund, ['contractor', 'realization']);
		/** Не toISOString(): иначе сдвиг на предыдущий календарный день вперёд относительно УПД (MSK и т.п.). */
		const documentDate =
			refund.documentDate instanceof Date
				? RefundRequestResolver.formatRefundDocumentYmdLocal(refund.documentDate)
				: String(refund.documentDate ?? '');
		/** Не через FKDataLoader: при int8/bigint id ключ в Map не совпадает с number — контрагент терялся, в docx пустой contractor_name. */
		const rawContractorId = refund.contractor?.id;
		const contractorPk =
			rawContractorId == null ? NaN : Number(rawContractorId as number | bigint);
		const contractor =
			Number.isFinite(contractorPk) && contractorPk > 0
				? await this.em.findOne(ContractorEntity, { id: contractorPk })
				: null;
		const brand = refund.brand?.id
			? await this.fkDataLoader.create(BrandEntity).load(refund.brand.id)
			: null;

		const code1c = contractor?.code1c?.trim() ?? '';
		const realizationRowId =
			refund.realization?.id != null ? Number(refund.realization.id) : null;
		const linesByNomen = new Map<string, RawUpdProductItem>();
		if (code1c && realizationRowId != null && Number.isFinite(Number(realizationRowId))) {
			const realization = await this.em.findOne(RealizationEntity, {
				id: Number(realizationRowId),
			});
			const onecDocId = realization?.onecId?.trim();
			if (onecDocId) {
				try {
					const rawDoc = await this.upd1cService.findUpdDocumentByOnecId(
						code1c,
						onecDocId,
					);
					for (const line of rawDoc?.Товары?.Список ?? []) {
						const k = Upd1cService.normalizeNomenclatureKey1c(line.НоменклатураКод);
						if (k) {
							linesByNomen.set(k, line);
						}
					}
				} catch (err) {
					this.logger.warn(
						`Повторная генерация: не удалось получить строки реализации из 1С: ${err instanceof Error ? err.message : String(err)}`,
					);
				}
			}
		}

		const productLines = await Promise.all(
			(products ?? []).map(async product => {
				let article = product.product?.oem ?? undefined;
				let name = product.nameFromDocument;
				let gtd = product.gtd ?? undefined;
				let p1c: Product1cEntity | null = null;
				const pid = product.product?.id;
				if (pid != null) {
					await this.em.populate(product, ['product.brand']);
					if (linesByNomen.size > 0) {
						p1c = await this.em.findOne(Product1cEntity, {
							product: pid,
							markDel: false,
						});
						const nk = p1c?.idref1c
							? Upd1cService.normalizeNomenclatureKey1c(p1c.idref1c)
							: '';
						const line = nk ? linesByNomen.get(nk) : undefined;
						if (line) {
							const a = String(line.Артикул ?? '').trim();
							if (a) {
								article = a;
							}
							const nm = String(line.НоменклатураНаименование ?? '').trim();
							if (nm) {
								name = nm;
							}
							const g = String(line.НомерГТД ?? '').trim();
							if (g) {
								gtd = g;
							}
						}
					}
				}
				return {
					article,
					nomenclatureCode: p1c?.idref1c ?? undefined,
					productId: product.product?.id,
					brandId: product.product?.brand?.id,
					name,
					qtyPurchased: product.qty,
					qtyReturn: product.qty,
					price: product.priceFromDocument,
					gtd,
				};
			}),
		);

		return {
			contractor: {
				title: contractor?.title ?? undefined,
				fullName: contractor?.fullName?.trim() || undefined,
				code1c: contractor?.code1c ?? undefined,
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
				realizationId:
					refund.realization?.id != null ? Number(refund.realization.id) : undefined,
			},
			reasonId: refund.reason.id,
			qualitySubtype: refund.qualitySubtype ?? undefined,
			brandId: brand?.id != null ? Number(brand.id) : undefined,
			products: productLines,
		};
	}
}
