import { InjectQueue, Processor, WorkerHost, OnWorkerEvent } from '@nestjs/bullmq';
import { OdataBuilderServiceKA, OdataBuilderServiceKATestPerehod } from '@ets/service';
import { Logger } from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import { CreateRequestContext, EntityManager } from '@mikro-orm/postgresql';
import { BULL_JOBS_TELEGRAM, BULL_QUEUES, ORDER_1C_JOBS } from '@ets/config';
import { Job, Queue } from 'bullmq';
import { Order1cService } from './order1c.service';

@Processor(BULL_QUEUES.ORDERS_1C)
export class Order1cProcessor extends WorkerHost {
	private logger = new Logger(Order1cProcessor.name);

	activeJob: Job | null;

	constructor(
		private kaWww: OdataBuilderServiceKA,
		private kaTestPerehodWww: OdataBuilderServiceKATestPerehod,
		private moduleRef: ModuleRef,
		@InjectQueue(BULL_QUEUES.TELEGRAM) private telegramQueue: Queue<Job<any>>,
		private em: EntityManager,
	) {
		super();
	}

	log(str: string) {
		this.logger.debug(str);
		this.activeJob.log(str);
	}

	@CreateRequestContext()
	async process(job: Job<any>): Promise<any> {
		this.activeJob = job;
		const service = await this.moduleRef.resolve(Order1cService);
		// Устанавливаем EntityManager с правильным контекстом запроса
		service.setEm(this.em);

		switch (job.name) {
			case ORDER_1C_JOBS.ORDER_1C_CREATE:
				service.setKa(this.kaWww);
				return service.createOrder1C(job.data.id, true, (str: string) => this.log(str));
			case ORDER_1C_JOBS.ORDER_1C_PEREHOD_CREATE:
				service.setKa(this.kaTestPerehodWww);
				return service.createOrder1C(job.data.id, false, (str: string) => this.log(str));
			case ORDER_1C_JOBS.ORDER_1C_REFUND_CREATE:
				service.setKa(this.kaTestPerehodWww);
				return service.createRefundRequest1C(job.data.id, (str: string) => this.log(str));
			// case ORDER_1C_JOBS.ORDER_1C_TRANSFER_CREATE:
			// service.setKa(this.kaWww);
			// return service.createTransferOrder1C(job.data.id, (str: string) => this.log(str));
			default:
				throw new Error(`Unknown job type: ${job.name}`);
		}
	}

	@OnWorkerEvent('failed')
	async onFailed(job: Job<any>, error: Error): Promise<void> {
		if (
			(job.opts.attempts && job.attemptsMade >= job.opts.attempts) ||
			!job.opts?.attempts ||
			job.opts.attempts === 0
		) {
			this.telegramQueue.add(BULL_JOBS_TELEGRAM.ORDER_1C_CREATE_FAIL, {
				userId: 5,
				content: `Ошибка при создании заказа ${job.data.id}: ${error.message}`,
			});
		}
	}
}
