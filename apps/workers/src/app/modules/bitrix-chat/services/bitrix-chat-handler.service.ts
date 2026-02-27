import { Injectable, Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { CreateRequestContext, EntityManager } from '@mikro-orm/core';
import { RefundRequestBitrixService } from '@ets/service';

@Injectable()
export class BitrixChatHandlerService {
	private readonly logger = new Logger(BitrixChatHandlerService.name);

	constructor(
		private readonly em: EntityManager,
		private readonly refundBitrixService: RefundRequestBitrixService,
	) {}

	@CreateRequestContext()
	async createDealAndChat(job: Job): Promise<void> {
		const { refundRequestId } = job.data;
		await job.log(`Creating chat for refund request ${refundRequestId}`);
		const result = await this.refundBitrixService.createDealAndChat(refundRequestId);
		await job.log(`Created chat ${result.chatId} (deal will be linked when Bitrix deal title contains #rr${refundRequestId})`);
	}

	@CreateRequestContext()
	async sendMessage(job: Job): Promise<void> {
		const { messageId, refundRequestId } = job.data;
		await job.log(`Sending message ${messageId} to Bitrix`);
		await this.refundBitrixService.sendMessageToBitrix(messageId, refundRequestId);
		await job.log(`Message ${messageId} sent successfully`);
	}

	@CreateRequestContext()
	async processIncoming(job: Job): Promise<void> {
		const payload = job.data;
		await job.log(`Processing incoming message from Bitrix`);
		await this.refundBitrixService.processIncomingMessage(payload);
		await job.log(`Incoming message processed`);
	}

	@CreateRequestContext()
	async processStageChange(job: Job): Promise<void> {
		const payload = job.data;
		await job.log(`Processing deal stage change`);
		await this.refundBitrixService.processDealStageChange(payload);
		await job.log(`Stage change processed`);
	}

	@CreateRequestContext()
	async sendAttachment(job: Job): Promise<void> {
		const { messageId, refundRequestId } = job.data;
		await job.log(`Sending attachment for message ${messageId}`);
		await this.refundBitrixService.sendMessageToBitrix(messageId, refundRequestId);
		await job.log(`Attachment sent`);
	}

	@CreateRequestContext()
	async downloadAttachment(job: Job): Promise<void> {
		const { fileUrl, fileName, refundRequestId, messageId } = job.data;
		await job.log(`Downloading attachment from Bitrix: ${fileName}`);
		const fileId = await this.refundBitrixService.downloadAndSaveAttachment(
			fileUrl,
			fileName,
			refundRequestId,
			messageId,
		);
		await job.log(`Attachment downloaded, fileId=${fileId}`);
	}
}
