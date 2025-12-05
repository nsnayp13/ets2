import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { BITRIX_JOBS, BULL_QUEUES } from '@ets/config';
import { BitrixCallHandlerService } from './services/bitrix-call-handler.service';
import { BitrixDealHandlerService } from './services/bitrix-deal-handler.service';
import { BitrixUserSyncService } from './services/bitrix-user-sync.service';
import { BitrixLeadHandlerService } from './services/bitrix-lead-handler.service';

@Processor(BULL_QUEUES.BITRIX, {
	limiter: {
		max: 1,
		duration: 2000,
	},
})
export class BitrixProcessor extends WorkerHost {
	private readonly logger = new Logger(BitrixProcessor.name);

	constructor(
		private readonly callHandler: BitrixCallHandlerService,
		private readonly dealHandler: BitrixDealHandlerService,
		private readonly userSync: BitrixUserSyncService,
		private readonly leadHandler: BitrixLeadHandlerService,
	) {
		super();
	}

	async process(job: Job): Promise<any> {
		this.logger.debug(`Processing Bitrix24 job: ${job.name}`);

		switch (job.name) {
			case BITRIX_JOBS.SYNC_USERS:
				return await this.userSync.syncUsers(job.data);

			case BITRIX_JOBS.WEBHOOK_EVENT:
				return await this.userSync.handleWebhookEvent(job.data);

			case BITRIX_JOBS.CREATE_LEAD_FROM_REGISTRATION:
				return await this.leadHandler.createLeadFromRegistration(job.data);

			case BITRIX_JOBS.CREATE_DEAL_FROM_MANGO_CALL:
				return await this.dealHandler.createDealFromMangoCall(job);

			case BITRIX_JOBS.CREATE_DEAL_FROM_CALLBACK_REQUEST:
				return await this.dealHandler.createDealFromCallbackRequest(job);

			case BITRIX_JOBS.PROCESS_UNLINKED_CALL:
				return await this.callHandler.processUnlinkedCall(
					job.data.callId,
					job,
					job.data.webhookData || {},
				);

			case BITRIX_JOBS.CREATE_DEAL_UNKNOWN_PHONE:
				return await this.callHandler.createDealFromUnknownPhone(job.data.callId, job);

			default:
				this.logger.warn(`Unknown job name: ${job.name}`);
				return null;
		}
	}
}
