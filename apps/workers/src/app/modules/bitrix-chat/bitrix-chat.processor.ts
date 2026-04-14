import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { BITRIX_CHAT_JOBS, BULL_QUEUES, Bitrix24Config } from '@ets/config';
import { BitrixChatHandlerService } from './services/bitrix-chat-handler.service';

@Processor(BULL_QUEUES.BITRIX_CHAT, {
	limiter: {
		max: 2,
		duration: 1000,
	},
})
export class BitrixChatProcessor extends WorkerHost {
	private readonly logger = new Logger(BitrixChatProcessor.name);

	constructor(
		private readonly handler: BitrixChatHandlerService,
		private readonly bitrix24Config: Bitrix24Config,
	) {
		super();
	}

	async process(job: Job): Promise<any> {
		if (!this.bitrix24Config.refundIntegrationEnabled) {
			this.logger.warn(
				`Bitrix refund integration disabled. Skip chat job ${job.name} (${String(job.id)})`,
			);
			return { skipped: true, reason: 'bitrix_refund_integration_disabled' };
		}
		this.logger.debug(`Processing BitrixChat job: ${job.name}`);

		switch (job.name) {
			case BITRIX_CHAT_JOBS.CREATE_REFUND_DEAL_AND_CHAT:
				return this.handler.createDealAndChat(job);

			case BITRIX_CHAT_JOBS.SEND_MESSAGE_TO_BITRIX:
				return this.handler.sendMessage(job);

			case BITRIX_CHAT_JOBS.INCOMING_MESSAGE_FROM_BITRIX:
				return this.handler.processIncoming(job);

			case BITRIX_CHAT_JOBS.REFUND_DEAL_STAGE_CHANGED:
				return this.handler.processStageChange(job);

			case BITRIX_CHAT_JOBS.SEND_ATTACHMENT_TO_BITRIX:
				return this.handler.sendAttachment(job);

			case BITRIX_CHAT_JOBS.DOWNLOAD_ATTACHMENT_FROM_BITRIX:
				return this.handler.downloadAttachment(job);

			default:
				this.logger.warn(`Unknown job name: ${job.name}`);
				return null;
		}
	}
}
