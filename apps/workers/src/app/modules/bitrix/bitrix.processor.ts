import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { BITRIX_JOBS, BULL_QUEUES } from '@ets/config';
import { BitrixCallHandlerService } from './services/bitrix-call-handler.service';
import { BitrixDealHandlerService } from './services/bitrix-deal-handler.service';
import { BitrixUserSyncService } from './services/bitrix-user-sync.service';
import { BitrixLeadHandlerService } from './services/bitrix-lead-handler.service';
import { BitrixLoyalClientsService } from './services/bitrix-loyal-clients.service';
import { BitrixOrderHandlerService } from './services/bitrix-order-handler.service';
import { BitrixMoveHandlerService } from './services/bitrix-move-handler.service';
import { BitrixPdzHandlerService } from './services/bitrix-pdz-handler.service';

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
		private readonly loyalClientsService: BitrixLoyalClientsService,
		private readonly orderHandler: BitrixOrderHandlerService,
		private readonly moveHandler: BitrixMoveHandlerService,
		private readonly pdzHandler: BitrixPdzHandlerService,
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

			case BITRIX_JOBS.PROCESS_LOYAL_CLIENTS: {
				const result = await this.loyalClientsService.processLoyalClients(job);
				this.logger.log(
					`Обработка постоянных клиентов завершена. Обработано: ${result.totalProcessed}, обновлено: ${result.totalUpdated}, создано: ${result.totalCreated}`,
				);
				return result;
			}

			case BITRIX_JOBS.CREATE_DEAL_FROM_MANGO_ACCOUNT:
				return await this.dealHandler.createDealFromMangoAccount(job);

			case BITRIX_JOBS.DEAL_WEBHOOK_EVENT:
				return await this.dealHandler.handleDealWebhookEvent(job);

			case BITRIX_JOBS.PROCESS_ORDERS: {
				const result = await this.orderHandler.processOrders(job);
				this.logger.log(
					`Обработка заказов завершена. Обработано: ${result.totalProcessed}, создано: ${result.totalCreated}, обновлено: ${result.totalUpdated}`,
				);
				return result;
			}

			case BITRIX_JOBS.PROCESS_MOVES: {
				const result = await this.moveHandler.processMoves(job);
				this.logger.log(
					`Обработка перемещений завершена. Обработано: ${result.totalProcessed}, создано: ${result.totalCreated}, обновлено: ${result.totalUpdated}`,
				);
				return result;
			}

			case BITRIX_JOBS.PROCESS_PDZ: {
				const result = await this.pdzHandler.processPdz(job);
				this.logger.log(
					`Обработка ПДЗ завершена. Обработано: ${result.totalProcessed}, создано: ${result.totalCreated}, обновлено: ${result.totalUpdated}`,
				);
				return result;
			}

			default:
				this.logger.warn(`Unknown job name: ${job.name}`);
				return null;
		}
	}
}
