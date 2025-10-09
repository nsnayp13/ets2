import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';
import { CoreConfig, REDIS_STREAMS, REDIS_PUBSUB } from '@ets/config';
import { OneSDocumentEventInterface } from './interfaces/one-s-document.interface';

/**
 * Сервис для работы с Redis Stream событий документов из 1С
 *
 * @description
 * Универсальный сервис для обработки любых документов из 1С:
 * - Номенклатура, Контрагенты, Склады, Заказы и т.д.
 * - Каждое событие - отдельная запись в Stream
 * - Одно уведомление в Pub/Sub на пакет событий
 */
@Injectable()
export class OneSDocumentStreamService implements OnModuleDestroy {
	private readonly logger = new Logger(OneSDocumentStreamService.name);
	private readonly streamKey = REDIS_STREAMS.ONE_S_DOCUMENTS;
	private readonly pubsubKey = REDIS_PUBSUB.ONE_S_DOCUMENTS;
	/** Время жизни записей в стриме - 3 суток в миллисекундах */
	private readonly ttlMs = 3 * 24 * 60 * 60 * 1000;

	private redis: Redis;

	constructor(private readonly coreConfig: CoreConfig) {
		this.initializeRedis();
	}

	private initializeRedis(): void {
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

		this.redis.on('ready', () =>
			this.logger.log(`Redis ready for 1C documents stream (${this.streamKey})`),
		);
		this.redis.on('end', () =>
			this.logger.warn(`Redis connection ended for 1C documents stream (${this.streamKey})`),
		);
		this.redis.on('error', (err: Error) =>
			this.logger.error(`Redis error for 1C documents stream: ${err.message}`, err.stack),
		);
	}

	/**
	 * Вычисляет минимальный ID для записей в стриме (записи старше удаляются)
	 */
	private getMinStreamId(): string {
		const minTimestamp = Date.now() - this.ttlMs;
		return `${minTimestamp}-0`;
	}

	/**
	 * Отправка событий документов из 1С в стрим и уведомление в Pub/Sub
	 *
	 * @param events - Массив событий документов (любой тип: Номенклатура, Контрагент и т.д.)
	 * @returns Количество успешно отправленных событий
	 *
	 * @description
	 * - Каждое событие отправляется отдельной записью в Stream
	 * - После успешной отправки отправляется одно уведомление в Pub/Sub с разбивкой по типам документов
	 */
	async sendEvents(events: OneSDocumentEventInterface[]): Promise<number> {
		if (!events || events.length === 0) {
			this.logger.warn('No events to send to stream');
			return 0;
		}

		let successCount = 0;
		const errors: Error[] = [];
		const minId = this.getMinStreamId();

		// Отправляем каждое событие отдельной записью в Stream
		for (const [index, event] of events.entries()) {
			try {
				const streamId = await this.redis.xadd(
					this.streamKey,
					'MINID',
					'~', // APPROXIMATE - более производительный вариант
					minId,
					'*', // автоматическая генерация ID
					'documentName',
					event.documentName,
					'GUID',
					event.GUID,
					'timestamp',
					event.timestamp.toISOString(),
				);

				if (streamId) {
					successCount++;
					this.logger.debug(
						`Event ${index + 1}/${events.length} added to stream ${this.streamKey} with ID: ${streamId}`,
					);
				} else {
					throw new Error(`Failed to add event to stream (no stream ID returned)`);
				}
			} catch (error) {
				errors.push(error as Error);
				this.logger.error(
					`Failed to send event ${index + 1}/${events.length} (${event.documentName}, GUID: ${event.GUID}): ${(error as Error).message}`,
					(error as Error).stack,
				);
			}
		}

		// Подсчитываем количество событий по типам документов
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
			`Sent ${successCount}/${events.length} document events to stream ${this.streamKey} (${typesInfo})`,
		);

		if (errors.length > 0) {
			this.logger.warn(
				`Failed to send ${errors.length} events. First error: ${errors[0].message}`,
			);
		}

		// Отправляем одно уведомление в Pub/Sub о том, что были обработаны события
		if (successCount > 0) {
			try {
				const publishedCount = await this.redis.publish(
					this.pubsubKey,
					JSON.stringify({
						count: successCount,
						documentTypes,
						timestamp: new Date().toISOString(),
					}),
				);
				this.logger.debug(
					`Published notification to ${this.pubsubKey}, received by ${publishedCount} subscribers`,
				);
			} catch (error) {
				this.logger.error(
					`Failed to publish notification to ${this.pubsubKey}: ${(error as Error).message}`,
					(error as Error).stack,
				);
			}
		}

		return successCount;
	}

	/**
	 * Отправка одного события документа в стрим и уведомление в Pub/Sub
	 *
	 * @param event - Событие документа из 1С (любой тип)
	 * @returns ID записи в стриме или null в случае ошибки
	 */
	async sendEvent(event: OneSDocumentEventInterface): Promise<string | null> {
		try {
			const minId = this.getMinStreamId();
			const streamId = await this.redis.xadd(
				this.streamKey,
				'MINID',
				'~',
				minId,
				'*',
				'documentName',
				event.documentName,
				'GUID',
				event.GUID,
				'timestamp',
				event.timestamp.toISOString(),
			);

			if (streamId) {
				this.logger.debug(
					`Event added to stream ${this.streamKey} with ID: ${streamId} (${event.documentName}, GUID: ${event.GUID})`,
				);

				// Отправляем уведомление в Pub/Sub
				try {
					await this.redis.publish(
						this.pubsubKey,
						JSON.stringify({
							count: 1,
							documentTypes: {
								[event.documentName]: 1,
							},
							timestamp: new Date().toISOString(),
						}),
					);
				} catch (error) {
					this.logger.error(
						`Failed to publish notification: ${(error as Error).message}`,
					);
				}
			}

			return streamId;
		} catch (error) {
			this.logger.error(
				`Failed to send event (${event.documentName}, GUID: ${event.GUID}): ${(error as Error).message}`,
				(error as Error).stack,
			);
			return null;
		}
	}

	/**
	 * Закрытие соединения с Redis
	 */
	async onModuleDestroy(): Promise<void> {
		try {
			await this.redis.quit();
			this.logger.log('Redis connection closed for 1C documents stream');
		} catch (error) {
			this.logger.error(
				`Failed to close Redis connection: ${(error as Error).message}`,
				(error as Error).stack,
			);
		}
	}
}
