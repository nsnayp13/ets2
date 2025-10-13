import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq';
import { Job, Queue } from 'bullmq';
import { BULL_QUEUES, CoreConfig, REDIS_STREAMS } from '@ets/config';
import { Logger, OnModuleDestroy } from '@nestjs/common';
import { CreateRequestContext } from '@mikro-orm/core';
import Redis from 'ioredis';
import {
	OdataRegisterResponseDto,
	OdataService,
	OutboxTaskEntity,
	OutboxTaskRepository,
	OutboxTaskService,
	OneSDocumentStreamService,
	OneSDocumentEventInterface,
	OneSDocumentPayloadInterface,
} from '@ets/service';
import { EntityManager } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { WORKERS_PROCESS_NAMES } from '../../shared/enums/process-names.enum';

/**
 * Type guard для проверки payload документов из 1С
 */
function isOneSDocumentPayload(data: unknown): data is OneSDocumentPayloadInterface {
	if (!data || typeof data !== 'object') {
		return false;
	}

	const hasRequiredProps = 'domain' in data && 'type' in data && 'payload' in data;

	if (!hasRequiredProps) {
		return false;
	}

	const payload = data as Record<string, unknown>;

	if (typeof payload.domain !== 'string' || typeof payload.type !== 'string') {
		return false;
	}

	if (!payload.payload || typeof payload.payload !== 'object') {
		return false;
	}

	const innerPayload = payload.payload as Record<string, unknown>;
	return 'params' in innerPayload;
}

@Processor(BULL_QUEUES.ONE_S)
export class OneSProcessor extends WorkerHost implements OnModuleDestroy {
	private logger = new Logger(OneSProcessor.name);
	private redis: Redis;
	private streamKey = REDIS_STREAMS.ONE_S_REGISTER_RECORDS;

	constructor(
		private em: EntityManager,
		private outboxTaskService: OutboxTaskService,
		private OdataService: OdataService,
		@InjectQueue(BULL_QUEUES.ONE_S) private oneSQueue: Queue,
		@InjectQueue(BULL_QUEUES.ONE_S_OFFERS_PROCESSING) private oneSOffersQueue: Queue,
		@InjectRepository(OutboxTaskEntity)
		private outboxTaskRepository: OutboxTaskRepository,
		private coreConfig: CoreConfig,
		private readonly documentStreamService: OneSDocumentStreamService,
	) {
		super();
		// Инициализируем подключение к Redis для работы со стримами
		this.redis = new Redis({
			host: this.coreConfig.redisHost,
			port: this.coreConfig.redisPort,
			username: this.coreConfig.redisUsername,
			password: this.coreConfig.redisPassword,
			maxRetriesPerRequest: null,
			retryStrategy: (times: number) => Math.min(times * 500, 10000),
			enableReadyCheck: true,
			reconnectOnError: (err: Error) => {
				const message = err.message.toLowerCase();
				return (
					message.includes('read only') ||
					message.includes('econnreset') ||
					message.includes('socket closed')
				);
			},
		});

		this.redis.on('ready', () => this.logger.log('Redis ready (streams)'));
		this.redis.on('end', () => this.logger.warn('Redis connection ended (streams)'));
		this.redis.on('error', (err: Error) =>
			this.logger.error(`Redis error (streams): ${err.message}`, err.stack),
		);

		this.logger.log('Redis подключение для стримов инициализировано');
	}

	@CreateRequestContext()
	async process(job: Job<any, any, string>): Promise<any> {
		switch (job.name) {
			case WORKERS_PROCESS_NAMES.ADD_REGISTER_TASKS:
				return this.handleAddRegisterTasks(job);
			case WORKERS_PROCESS_NAMES.GET_NEW_TASKS:
				return this.makeProcessedTasks();
			case WORKERS_PROCESS_NAMES.ONE_S_KA_EVENT:
				return this.handleKaEvent(job);
			case WORKERS_PROCESS_NAMES.PROCESS_ONE_S_DOCUMENTS:
				return this.processDocumentEvents(job);
			default:
				this.logger.error(`Unknown job name: ${job.name}`);
				throw new Error(`Unsupported job type: ${job.name}`);
		}
	}

	async onModuleDestroy() {
		try {
			await this.redis.quit();
			this.logger.log('Redis соединение (streams) закрыто');
		} catch (err) {
			this.logger.error(
				`Ошибка при закрытии Redis соединения (streams): ${(err as Error).message}`,
				(err as Error).stack,
			);
		}
	}

	@CreateRequestContext()
	private async handleAddRegisterTasks(job: Job): Promise<{ success: boolean; count: number }> {
		const jobId = job.id;
		const startTime = Date.now();
		this.logger.log(startTime);
		this.logger.warn(`[Job ${jobId}, ${job.name}] Starting register synchronization`);

		try {
			// 2. Получаем последнюю дату записи
			const lastDate = await this.outboxTaskService.getLastDateOfTask();

			// 3. Получаем данные из OData
			const records = await this.OdataService.getRegisterRecords(lastDate);

			this.logger.log(`[Job ${jobId}] Received ${records.length} records from OData`);

			// 4. Отправляем records в стрим
			if (records.length > 0) {
				await this.sendRecordsToStream(jobId, records);
				this.logger.log(`[Job ${jobId}] Sent ${records.length} records to stream`);

				// 5. Создаем задачи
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
				`[Job ${jobId}] Failed after ${duration}ms: ${(error as Error).message}`,
				(error as Error).stack,
			);
			throw error;
		}
	}

	@CreateRequestContext()
	private async makeProcessedTasks(): Promise<{ processed: number }> {
		const tasks = await this.outboxTaskRepository.getIdsAndIdentityJsonsOfNewTasks();
		if (tasks.length === 0) {
			return { processed: 0 };
		}

		const taskIds = tasks.map(t => t.id);
		await this.outboxTaskRepository.markAsProcessing(taskIds);

		for (const task of tasks) {
			await this.oneSOffersQueue.add(WORKERS_PROCESS_NAMES.PROCESS_OFFERS, { task });
		}

		return { processed: tasks.length };
	}

	/**
	 * Обработка события 'ka' из 1С
	 *
	 * @description
	 * Получает EventDto из контроллера и проверяет payload.
	 * Отправляет документы (любого типа) в обработчик документов 1С.
	 */
	@CreateRequestContext()
	private async handleKaEvent(job: Job): Promise<{ success: boolean; documentsCount: number }> {
		const jobId = job.id;
		this.logger.log(`[Job ${jobId}] Received 'ka' event from 1C`);

		try {
			const eventDto = job.data;
			const payload = eventDto?.payload;

			// Проверяем структуру: payload может быть либо прямо с jobData, либо это сам jobData
			const jobData = payload?.jobData || payload;

			if (!jobData || typeof jobData !== 'object') {
				this.logger.warn(`[Job ${jobId}] Invalid payload structure`);
				return { success: false, documentsCount: 0 };
			}

			const innerPayload = jobData.payload;

			// Проверяем, что есть массив items с документами
			if (
				innerPayload?.params?.items &&
				Array.isArray(innerPayload.params.items) &&
				innerPayload.params.items.length > 0
			) {
				const documentsCount = innerPayload.params.items.length;

				// Получаем статистику по типам документов
				const documentTypes = innerPayload.params.items.reduce(
					(acc: Record<string, number>, item: { documentName: string }) => {
						acc[item.documentName] = (acc[item.documentName] || 0) + 1;
						return acc;
					},
					{},
				);

				const typesInfo = Object.entries(documentTypes)
					.map(([name, count]) => `${name}: ${count}`)
					.join(', ');

				this.logger.log(
					`[Job ${jobId}] Detected ${documentsCount} documents from 1C (${typesInfo})`,
				);

				// Отправляем в универсальный обработчик документов
				await this.oneSQueue.add(WORKERS_PROCESS_NAMES.PROCESS_ONE_S_DOCUMENTS, {
					domain: jobData.domain || 'oneS',
					type: jobData.type || 'ka',
					payload: innerPayload,
				});

				return { success: true, documentsCount };
			}

			this.logger.warn(`[Job ${jobId}] No documents found in payload`);
			return { success: false, documentsCount: 0 };
		} catch (error) {
			this.logger.error(
				`[Job ${jobId}] Failed to handle 'ka' event: ${(error as Error).message}`,
				(error as Error).stack,
			);
			throw error;
		}
	}

	private async createOutboxTasks(
		jobId: string,
		records: OdataRegisterResponseDto[],
	): Promise<void> {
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
					dateCreate: new Date(record.dateCreate),
					identityJson: record.identityJson,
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

	private async saveTasksIndividually(
		records: OdataRegisterResponseDto[],
		jobId: string,
	): Promise<void> {
		for (const [index, record] of records.entries()) {
			try {
				await this.outboxTaskService.createOutboxTask(
					`AccumulationRegister_ОстаткиТоваровКомпании`,
					new Date(record.dateCreate),
					record.identityJson,
				);
			} catch (error) {
				this.logger.error(
					`[Job ${jobId}] Failed to create task for record ${record} (index ${index}): ${error.message}`,
				);
			}
		}
	}

	/**
	 * Отправляет records в Redis стрим
	 */
	private async sendRecordsToStream(
		jobId: string,
		records: OdataRegisterResponseDto[],
	): Promise<void> {
		try {
			for (const [index, record] of records.entries()) {
				const streamData = {
					register: 'AccumulationRegister_ОстаткиТоваровКомпании',
					dateCreate: record.dateCreate,
					identityJson: {
						['Номенклатура_Key']: record.identityJson['Номенклатура_Key'],
						['СкладКомпании_Key']: record.identityJson['СкладКомпании_Key'],
					},
				};

				const streamId = await this.redis.xadd(
					this.streamKey,
					'*', // автоматическая генерация ID
					'data',
					JSON.stringify(streamData),
				);

				if (!streamId) {
					throw new Error(`Не удалось записать запись ${index} в стрим`);
				}

				this.logger.debug(
					`[Job ${jobId}] Записали запись ${index} в стрим ${this.streamKey} с ID: ${streamId}`,
				);
			}
		} catch (error) {
			this.logger.error(
				`[Job ${jobId}] Ошибка отправки records в стрим: ${(error as Error).message}`,
				(error as Error).stack,
			);
			throw error;
		}
	}

	/**
	 * Обработка событий документов из 1С
	 *
	 * @param job - Задача с данными о документах
	 * @returns Количество успешно отправленных событий в стрим
	 *
	 * @example Формат входных данных job.data:
	 * ```json
	 * {
	 *   "domain": "oneS",
	 *   "type": "ka",
	 *   "payload": {
	 *     "params": {
	 *       "items": [
	 *         { "documentName": "Номенклатура", "GUID": "xxx" },
	 *         { "documentName": "Контрагент", "GUID": "yyy" },
	 *         { "documentName": "Склад", "GUID": "zzz" }
	 *       ]
	 *     }
	 *   }
	 * }
	 * ```
	 */
	private async processDocumentEvents(
		job: Job,
	): Promise<{ sentCount: number; totalCount: number; documentTypes: Record<string, number> }> {
		const jobId = job.id;
		const startTime = Date.now();

		if (!isOneSDocumentPayload(job.data)) {
			throw new Error(`Invalid payload for job ${jobId}`);
		}

		const data = job.data;

		this.logger.log(
			`[Job ${jobId}] Starting 1C document events processing from ${data.domain}/${data.type}`,
		);

		try {
			const items = data.payload?.params?.items || [];

			if (items.length === 0) {
				this.logger.warn(`[Job ${jobId}] No items to process`);
				return { sentCount: 0, totalCount: 0, documentTypes: {} };
			}

			// Преобразуем элементы в события
			const events: OneSDocumentEventInterface[] = items.map(item => ({
				documentName: item.documentName,
				GUID: item.GUID,
				timestamp: new Date(),
			}));

			// Подсчитываем типы документов
			const documentTypes = events.reduce(
				(acc, event) => {
					acc[event.documentName] = (acc[event.documentName] || 0) + 1;
					return acc;
				},
				{} as Record<string, number>,
			);

			const typesInfo = Object.entries(documentTypes)
				.map(([name, count]) => `${name}: ${count}`)
				.join(', ');

			this.logger.log(
				`[Job ${jobId}] Prepared ${events.length} events for stream (${typesInfo})`,
			);

			// Отправляем события в стрим
			const sentCount = await this.documentStreamService.sendEvents(events);

			const duration = Date.now() - startTime;
			this.logger.log(
				`[Job ${jobId}] Completed in ${duration}ms. Sent ${sentCount}/${events.length} events to stream`,
			);

			return {
				sentCount,
				totalCount: events.length,
				documentTypes,
			};
		} catch (error) {
			const duration = Date.now() - startTime;
			this.logger.error(
				`[Job ${jobId}] Failed after ${duration}ms: ${(error as Error).message}`,
				(error as Error).stack,
			);
			throw error;
		}
	}
}
