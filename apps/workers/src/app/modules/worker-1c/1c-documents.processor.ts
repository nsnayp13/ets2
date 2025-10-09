import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Process } from '@nestjs/bull';
import { BULL_QUEUES } from '@ets/config';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import {
	OneSDocumentStreamService,
	OneSDocumentEventInterface,
	OneSDocumentPayloadInterface,
} from '@ets/service';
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

/**
 * Процессор для обработки событий документов из 1С
 *
 * @description
 * Универсальный обработчик для любых документов из 1С:
 * - Отправляет каждое событие отдельной записью в Redis Stream: `stream:1c:documents`
 * - Отправляет одно уведомление в Pub/Sub: `pubsub:1c:documents` с разбивкой по типам документов
 * - TTL записей в стриме: 3 суток
 *
 * Поддерживаемые документы: Номенклатура, Контрагент, Склад, Заказ и т.д.
 */
@Processor(BULL_QUEUES.ONE_S)
export class OneSDocumentsProcessor extends WorkerHost {
	private readonly logger = new Logger(OneSDocumentsProcessor.name);

	constructor(private readonly documentStreamService: OneSDocumentStreamService) {
		super();
	}

	async process(job: Job): Promise<unknown> {
		switch (job.name) {
			case WORKERS_PROCESS_NAMES.PROCESS_ONE_S_DOCUMENTS:
				return this.processDocumentEvents(job);
			default:
				this.logger.error(`Unknown job name: ${job.name}`);
				throw new Error(`Unsupported job type: ${job.name}`);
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
	@Process({ name: WORKERS_PROCESS_NAMES.PROCESS_ONE_S_DOCUMENTS, concurrency: 3 })
	async processDocumentEvents(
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
