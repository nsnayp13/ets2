import { Args, Mutation, Parent, Query, ResolveField, Resolver } from '@nestjs/graphql';
import { ForbiddenException, UseGuards } from '@nestjs/common';
import {
	AccountEntity,
	FileEntity,
	RefundRequestId,
	RefundRequestChatMessageService,
	RefundRequestEntity,
	RefundRequestService,
	UserEntity,
} from '@ets/service';
import { AuthGuard } from '../../guards/auth.guard';
import { AccountCtx, UserCtx } from '../../decorators/context.decorator';
import {
	RefundRequestChatMessageOutput,
} from './model/refund-request-chat-message.output';
import { RefundRequestChatMessageSendInput } from './model/refund-request-chat-message-send.input';
import { FileOutput } from '../file/model/file.output';
import { FileOutputMapper } from '../file/mappers/file-output.mapper';
import { FKDataLoader } from '../loaders/universal.loader';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { BULL_QUEUES, BITRIX_CHAT_JOBS, Bitrix24Config } from '@ets/config';
import { RefundRequestIdScalar } from './refund-request-id.scalar';
import { RefundRequestChatReadInput } from './model/refund-request-chat-read.input';
import { RefundRequestViewerMode } from './model/refund-request-viewer-mode.enum';
import { RefundRequestNotificationService } from './refund-request-notification.service';

@Resolver()
@UseGuards(AuthGuard)
export class RefundRequestChatResolver {
	constructor(
		private readonly chatService: RefundRequestChatMessageService,
		private readonly refundRequestService: RefundRequestService,
		private readonly refundRequestNotificationService: RefundRequestNotificationService,
		private readonly bitrix24Config: Bitrix24Config,
		@InjectQueue(BULL_QUEUES.BITRIX_CHAT) private readonly bitrixChatQueue: Queue,
	) {}

	@Query(() => [RefundRequestChatMessageOutput])
	async refundRequestChatMessages(
		@Args('refundRequestId', { type: () => RefundRequestIdScalar })
		refundRequestId: RefundRequestId,
		@AccountCtx() account: AccountEntity | null,
		@UserCtx() user: UserEntity | null,
	): Promise<RefundRequestChatMessageOutput[]> {
		const refund = await this.getAccessibleRefund(refundRequestId, account, user);
		const messages = await this.chatService.getMessages(refundRequestId);
		return messages.map(msg => ({
			id: msg.id,
			refundRequestId,
			text: msg.text,
			userType: msg.userType,
			userId: msg.userId,
			isRead: msg.isRead,
			isClient: this.isClientMessage(refund, msg.userId),
			dateCreate: msg.dateCreate,
			fileIds: msg.fileIds ?? null,
			attachments: msg.attachments.isInitialized()
				? msg.attachments.getItems().map(a => ({
						id: a.id,
						filename: a.filename,
						filepath: a.filepath,
					}))
				: [],
		}));
	}

	@Mutation(() => RefundRequestChatMessageOutput)
	async sendRefundRequestChatMessage(
		@Args('input') input: RefundRequestChatMessageSendInput,
		@AccountCtx() account: AccountEntity | null,
		@UserCtx() user: UserEntity | null,
	): Promise<RefundRequestChatMessageOutput> {
		const refund = await this.getAccessibleRefund(input.refundRequestId, account, user);
		const senderUserType = input.viewerMode === RefundRequestViewerMode.MANAGER
			? 'manager'
			: 'customer';
		const senderUserId = input.viewerMode === RefundRequestViewerMode.MANAGER
			? user?.id
			: account?.id;
		if (!senderUserId) {
			throw new ForbiddenException('Требуется авторизация');
		}

		if (input.viewerMode === RefundRequestViewerMode.MANAGER && !user?.id) {
			throw new ForbiddenException('Отправка от менеджера доступна только менеджеру');
		}

		if (input.viewerMode === RefundRequestViewerMode.CLIENT && !account?.id) {
			throw new ForbiddenException('Отправка от клиента требует клиентского аккаунта');
		}
		if (
			input.viewerMode === RefundRequestViewerMode.CLIENT &&
			RefundRequestService.isDraftStatusId(refund.status?.id)
		) {
			throw new ForbiddenException(
				'Пока заявка находится в черновике, сообщения клиента отправлять нельзя',
			);
		}

		const message = await this.chatService.sendMessage({
			refundRequestId: input.refundRequestId,
			text: input.text.trim(),
			userType: senderUserType,
			userId: senderUserId,
			fileIds: input.fileIds ?? null,
		});

		if (this.bitrix24Config.refundIntegrationEnabled) {
			await this.bitrixChatQueue.add(BITRIX_CHAT_JOBS.SEND_MESSAGE_TO_BITRIX, {
				messageId: message.id,
				refundRequestId: input.refundRequestId,
			});
		}
		await this.refundRequestNotificationService.notifyChatMessage(
			input.refundRequestId,
			senderUserType,
		);

		return {
			id: message.id,
			refundRequestId: input.refundRequestId,
			text: message.text,
			userType: message.userType,
			userId: message.userId,
			isRead: message.isRead,
			isClient: this.isClientMessage(refund, message.userId),
			dateCreate: message.dateCreate,
			fileIds: message.fileIds ?? null,
			attachments: [],
		};
	}

	@Mutation(() => Boolean)
	async markRefundRequestChatAsRead(
		@Args('input') input: RefundRequestChatReadInput,
		@AccountCtx() account: AccountEntity | null,
		@UserCtx() user: UserEntity | null,
	): Promise<boolean> {
		if (
			input.viewerMode === RefundRequestViewerMode.CLIENT &&
			(!account?.id || user?.id)
		) {
			return false;
		}

		if (input.viewerMode === RefundRequestViewerMode.MANAGER && !user?.id) {
			return false;
		}

		await this.getAccessibleRefund(input.refundRequestId, account, user);
		await this.chatService.markAsRead(
			input.refundRequestId,
			input.viewerMode === RefundRequestViewerMode.MANAGER ? 'manager' : 'customer',
		);
		return true;
	}

	private async getAccessibleRefund(
		refundRequestId: RefundRequestId,
		account: AccountEntity | null,
		user: UserEntity | null,
	): Promise<RefundRequestEntity> {
		const filter = user?.id
			? {
					ids: [refundRequestId],
				}
			: account?.id
				? { ids: [refundRequestId], customerIds: [account.id] }
				: null;

		if (!filter) {
			throw new ForbiddenException('Требуется авторизация');
		}

		const refund = (await this.refundRequestService.filter(filter))[0];
		if (!refund) {
			throw new ForbiddenException('Заявка на возврат не найдена или доступ запрещён');
		}

		return refund;
	}

	private isClientMessage(refund: RefundRequestEntity, userId: number): boolean {
		return refund.customer?.id != null && Number(refund.customer.id) === Number(userId);
	}
}

@Resolver(() => RefundRequestChatMessageOutput)
@UseGuards(AuthGuard)
export class RefundRequestChatMessageOutputResolver {
	constructor(
		private readonly fkDataLoader: FKDataLoader,
		private readonly fileOutputMapper: FileOutputMapper,
	) {}

	@ResolveField(() => [FileOutput], { nullable: true })
	async files(@Parent() msg: RefundRequestChatMessageOutput): Promise<FileOutput[]> {
		if (!msg.fileIds || msg.fileIds.length === 0) {
			return [];
		}
		const loader = this.fkDataLoader.create<FileEntity>(FileEntity);
		const entities = await Promise.all(msg.fileIds.map(id => loader.load(id)));
		return entities
			.filter((e): e is FileEntity => e !== null)
			.map(e => this.fileOutputMapper.entityToOutput(e));
	}
}
