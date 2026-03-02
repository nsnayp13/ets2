import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Job, Queue } from 'bullmq';
import { CreateRequestContext, EntityManager } from '@mikro-orm/core';
import { BULL_QUEUES } from '@ets/config';
import { BITRIX_CHAT_JOBS } from '@ets/config';
import { RefundRequestBitrixService } from '@ets/service';

@Injectable()
export class BitrixChatHandlerService {
	private readonly logger = new Logger(BitrixChatHandlerService.name);

	constructor(
		private readonly em: EntityManager,
		private readonly refundBitrixService: RefundRequestBitrixService,
		@InjectQueue(BULL_QUEUES.BITRIX_CHAT) private readonly bitrixChatQueue: Queue,
	) {}

	@CreateRequestContext()
	async createDealAndChat(job: Job): Promise<void> {
		const { refundRequestId } = job.data;
		await job.log(`Creating chat for refund request ${refundRequestId}`);
		const result = await this.refundBitrixService.createDealAndChat(refundRequestId);
		const dealInfo =
			result.imopenlinesLeadCreate && !('skipped' in result.imopenlinesLeadCreate) && result.imopenlinesLeadCreate.dealId
				? `, deal ${result.imopenlinesLeadCreate.dealId} linked, OPPORTUNITY set`
				: '';
		await job.log(`Created chat ${result.chatId}${dealInfo}`);
		const leadCreate = result.imopenlinesLeadCreate;
		await job.log(`imopenlines.crm.lead.create: ${JSON.stringify(leadCreate)}`);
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
		const downloadJobs = await this.refundBitrixService.processIncomingMessage(payload);
		if (downloadJobs.length > 0) {
			for (const d of downloadJobs) {
				await this.bitrixChatQueue.add(BITRIX_CHAT_JOBS.DOWNLOAD_ATTACHMENT_FROM_BITRIX, {
					fileUrl: d.fileUrl,
					fileName: d.fileName,
					refundRequestId: d.refundRequestId,
					messageId: d.messageId,
				});
			}
			await job.log(`Queued ${downloadJobs.length} attachment(s) for download`);
		}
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
