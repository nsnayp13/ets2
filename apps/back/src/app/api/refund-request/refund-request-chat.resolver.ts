import { Args, Int, Mutation, Parent, Query, ResolveField, Resolver } from '@nestjs/graphql';
import { ForbiddenException, UseGuards } from '@nestjs/common';
import {
	AccountEntity,
	FileEntity,
	RefundRequestChatMessageService,
	RefundRequestService,
} from '@ets/service';
import { AuthGuard } from '../../guards/auth.guard';
import { AccountCtx } from '../../decorators/context.decorator';
import {
	RefundRequestChatMessageOutput,
} from './model/refund-request-chat-message.output';
import { SendRefundRequestChatMessageInput } from './model/send-refund-request-chat-message.input';
import { FileOutput } from '../file/model/file.output';
import { FileOutputMapper } from '../file/mappers/file-output.mapper';
import { FKDataLoader } from '../loaders/universal.loader';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { BULL_QUEUES, BITRIX_CHAT_JOBS } from '@ets/config';

@Resolver()
@UseGuards(AuthGuard)
export class RefundRequestChatResolver {
	constructor(
		private readonly chatService: RefundRequestChatMessageService,
		private readonly refundRequestService: RefundRequestService,
		@InjectQueue(BULL_QUEUES.BITRIX_CHAT) private readonly bitrixChatQueue: Queue,
	) {}

	@Query(() => [RefundRequestChatMessageOutput])
	async refundRequestChatMessages(
		@Args('refundRequestId', { type: () => Int }) refundRequestId: number,
		@AccountCtx() account: AccountEntity,
	): Promise<RefundRequestChatMessageOutput[]> {
		await this.assertAccess(refundRequestId, account.id);
		const messages = await this.chatService.getMessages(refundRequestId);
		return messages.map(msg => ({
			id: msg.id,
			refundRequestId,
			text: msg.text,
			userType: msg.userType,
			userId: msg.userId,
			isRead: msg.isRead,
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
		@Args('input') input: SendRefundRequestChatMessageInput,
		@AccountCtx() account: AccountEntity,
	): Promise<RefundRequestChatMessageOutput> {
		await this.assertAccess(input.refundRequestId, account.id);
		const message = await this.chatService.sendMessage({
			refundRequestId: input.refundRequestId,
			text: input.text.trim(),
			userType: 'customer',
			userId: account.id,
			fileIds: input.fileIds ?? null,
		});

		await this.bitrixChatQueue.add(BITRIX_CHAT_JOBS.SEND_MESSAGE_TO_BITRIX, {
			messageId: message.id,
			refundRequestId: input.refundRequestId,
		});

		return {
			id: message.id,
			refundRequestId: input.refundRequestId,
			text: message.text,
			userType: message.userType,
			userId: message.userId,
			isRead: message.isRead,
			dateCreate: message.dateCreate,
			fileIds: message.fileIds ?? null,
			attachments: [],
		};
	}

	private async assertAccess(refundRequestId: number, accountId: number): Promise<void> {
		const exists = await this.refundRequestService.getById(refundRequestId, accountId);
		if (!exists) {
			throw new ForbiddenException('Заявка на возврат не найдена или доступ запрещён');
		}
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
