import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq';
import { Job, Queue } from 'bullmq';
import { BULL_QUEUES } from '@ets/config';
import { Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { CreateRequestContext } from '@mikro-orm/core';
import { ODataService, OutboxTaskService } from '@ets/service';
import { Process } from '@nestjs/bull';

@Processor(BULL_QUEUES.ONE_S)
export class OneSProcessor extends WorkerHost {
	private logger = new Logger(OneSProcessor.name);

	constructor(
		private outboxTaskService: OutboxTaskService,
		private odataService: ODataService,
		@InjectQueue(BULL_QUEUES.ONE_S) private oneSQueue: Queue,
	) {
		super();
	}

	@Cron(CronExpression.EVERY_SECOND)
	async scheduleSync() {
		const job = await this.oneSQueue.add(
			'sync-stock-tasks',
			{},
			{
				removeOnComplete: true,
				attempts: 3,
				backoff: { type: 'exponential', delay: 5000 },
			},
		);
		this.logger.debug(`sheduleSync: Job ${job.id} added`);
	}
	@CreateRequestContext()
	@Process('sync-stock-tasks')
	async process(job: Job): Promise<{ success: boolean; count: number }> {
		const jobId = job.id;
		const startTime = Date.now();
		this.logger.log(startTime);
		this.logger.log(`[Job ${jobId}] Starting stock synchronization`);

		try {
			// 1. Конфигурационные параметры
			const warehouseKey = '91889715-4212-11e8-80ef-00155d0a0c03';
			const fallbackMinutes = 10;

			// 2. Получаем последнюю дату задачи
			const lastDate = await this.getLastTaskDate(fallbackMinutes);
			this.logger.debug(`[Job ${jobId}] Using last date: ${lastDate.toISOString()}`);

			// 3. Получаем данные из OData
			const records = await this.odataService.getStockRecords(warehouseKey, lastDate);

			this.logger.log(`[Job ${jobId}] Received ${records.length} records from OData`);

			// 4. Создаем задачи
			if (records.length > 0) {
				await this.createOutboxTasks(jobId, records);
				this.logger.log(`[Job ${jobId}] Created ${records.length} outbox tasks`);
			} else {
				this.logger.log(`[Job ${jobId}] No new records found`);
			}

			const duration = Date.now() - startTime;
			this.logger.log(`[Job ${jobId}] Synchronization completed in ${duration}ms`);
			return { success: true, count: records.length };
		} catch (error) {
			const duration = Date.now() - startTime;
			this.logger.error(
				`[Job ${jobId}] Failed after ${duration}ms: ${error.message}`,
				error.stack,
			);
			throw error;
		}
	}

	private async getLastTaskDate(fallbackMinutes: number): Promise<Date> {
		try {
			const lastDate = await this.outboxTaskService.getLastTask();

			if (lastDate) {
				this.logger.debug(`Found last task date: ${lastDate.toISOString()}`);
				return lastDate;
			}

			// Если нет задач, используем фолбэк
			const fallbackDate = new Date(Date.now() - fallbackMinutes * 60 * 1000);
			this.logger.debug(`No tasks found, using fallback: ${fallbackDate.toISOString()}`);
			return fallbackDate;
		} catch (error) {
			this.logger.error('Error fetching last task date', error);
			// Возвращаем консервативное значение при ошибке
			return new Date(Date.now() - 24 * 60 * 60 * 1000); // 24 часа назад
		}
	}

	private async createOutboxTasks(jobId: string, records: any[]): Promise<void> {
		const batchSize = 100;
		let createdCount = 0;
		let errorCount = 0;

		this.logger.debug(`[Job ${jobId}] Creating tasks in batches of ${batchSize}`);

		for (let i = 0; i < records.length; i += batchSize) {
			const batch = records.slice(i, i + batchSize);
			const batchNumber = Math.floor(i / batchSize) + 1;

			try {
				const tasks = batch.map(record => ({
					name: `AccumulationRegister_ОстаткиТоваровКомпании`,
					dateCreated: new Date(record.Period),
				}));

				await this.outboxTaskService.createBatch(tasks);
				createdCount += batch.length;
				this.logger.debug(
					`[Job ${jobId}] Batch ${batchNumber} saved (${batch.length} tasks)`,
				);
			} catch (batchError) {
				errorCount += batch.length;
				this.logger.error(
					`[Job ${jobId}] Batch ${batchNumber} failed: ${batchError.message}`,
				);

				// Индивидуальное сохранение для проблемного батча
				await this.saveTasksIndividually(batch, jobId);
			}
		}

		// Итоговый отчет
		this.logger.log(`[Job ${jobId}] Tasks created: ${createdCount}, errors: ${errorCount}`);
	}

	private async saveTasksIndividually(records: any[], jobId: string): Promise<void> {
		for (const [index, record] of records.entries()) {
			try {
				await this.outboxTaskService.createOutboxTask(
					`AccumulationRegister_ОстаткиТоваровКомпании`,
					new Date(record.Period),
				);
			} catch (error) {
				this.logger.error(
					`[Job ${jobId}] Failed to create task for record ${record.id} (index ${index}): ${error.message}`,
				);
			}
		}
	}
}
