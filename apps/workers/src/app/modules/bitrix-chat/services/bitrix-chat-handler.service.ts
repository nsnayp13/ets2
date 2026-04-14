import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Job, Queue } from 'bullmq';
import { CreateRequestContext, EntityManager } from '@mikro-orm/core';
import { BULL_QUEUES, BITRIX_CHAT_JOBS, ORDER_1C_JOBS } from '@ets/config';
import { RefundRequestBitrixService } from '@ets/service';

@Injectable()
export class BitrixChatHandlerService {
	private readonly logger = new Logger(BitrixChatHandlerService.name);
	private readonly refundOnecStatusIds = [6, 7, 8];

	constructor(
		private readonly em: EntityManager,
		private readonly refundBitrixService: RefundRequestBitrixService,
		@InjectQueue(BULL_QUEUES.BITRIX_CHAT) private readonly bitrixChatQueue: Queue,
		@InjectQueue(BULL_QUEUES.ORDERS_1C) private readonly orders1cQueue: Queue,
	) {}

	@CreateRequestContext()
	async createDealAndChat(job: Job): Promise<void> {
		const { refundRequestId, initialMessageIds } = job.data as {
			refundRequestId: number;
			initialMessageIds?: number[];
		};
		await job.log(`Creating chat for refund request ${refundRequestId}`);
		const result = await this.refundBitrixService.createDealAndChat(refundRequestId);
		const dealInfo =
			result.imopenlinesLeadCreate && !('skipped' in result.imopenlinesLeadCreate) && result.imopenlinesLeadCreate.dealId
				? `, deal ${result.imopenlinesLeadCreate.dealId} linked, OPPORTUNITY set`
				: '';
		await job.log(`Created chat ${result.chatId}${dealInfo}`);
		const leadCreate = result.imopenlinesLeadCreate;
		await job.log(`imopenlines.crm.lead.create: ${JSON.stringify(leadCreate)}`);

		for (const messageId of initialMessageIds ?? []) {
			await this.bitrixChatQueue.add(BITRIX_CHAT_JOBS.SEND_MESSAGE_TO_BITRIX, {
				messageId,
				refundRequestId,
			});
		}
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
		// То же, что ушло в очередь из back (connector, line, messages) — в консоль процесса workers
		console.log('[BitrixChat] INCOMING_MESSAGE_FROM_BITRIX job.data:', JSON.stringify(payload, null, 2));

		await job.log(`Processing incoming message from Bitrix`);
		try {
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
				console.log('[BitrixChat] queued download jobs:', JSON.stringify(downloadJobs, null, 2));
			}
			await job.log(`Incoming message processed`);
		} catch (error) {
			const message = error instanceof Error ? error.stack || error.message : String(error);
			this.logger.error(`[BitrixChat] processIncoming failed for job ${String(job.id)}: ${message}`);
			throw error;
		}
	}

	@CreateRequestContext()
	async processStageChange(job: Job): Promise<void> {
		const payload = job.data;
		await job.log(`Processing deal stage change`);
		const result = await this.refundBitrixService.processDealStageChange(payload);
		if (
			result?.statusId != null &&
			this.refundOnecStatusIds.includes(Number(result.statusId))
		) {
			const refundRequestId = Number(result.refundRequestId);
			await this.orders1cQueue.add(
				ORDER_1C_JOBS.ORDER_1C_REFUND_CREATE,
				{ id: refundRequestId },
				{
					jobId: `refund-1c-${refundRequestId}`,
					attempts: 3,
					backoff: { type: 'exponential', delay: 5000 },
				},
			);
			await job.log(`Queued refund ${refundRequestId} for 1C creation`);
		}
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
