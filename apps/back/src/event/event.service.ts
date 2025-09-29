import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { BULL_QUEUES, REDIS_STREAMS, CoreConfig } from '@ets/config';
import { EventDto } from '../app/api/integrations/dto/event.dto';
import { EventSubject } from './event-subject.enum';
import Redis from 'ioredis';

// Типы для стандартизации структуры задач
interface QueueJobData {
	eventDto: EventDto;
	payload?: any;
}

@Injectable()
export class EventService {
	private redis: Redis;
	private streamKey = REDIS_STREAMS.ONE_S_KA_DATA;

	constructor(
		@InjectQueue(BULL_QUEUES.Events) private eventsQueue: Queue,
		@InjectQueue(BULL_QUEUES.HIT) private hitQueue: Queue,
		@InjectQueue(BULL_QUEUES.CALLS) private callsQueue: Queue,
		@InjectQueue(BULL_QUEUES.ACCOUNT) private accountQueue: Queue,
		@InjectQueue(BULL_QUEUES.ORDERS) private orderQueue: Queue,
		@InjectQueue(BULL_QUEUES.ONE_S) private oneSQueue: Queue,
		private coreConfig: CoreConfig,
	) {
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
	}

	async processEvent(eventDto: EventDto): Promise<EventDto> {
		console.log('Processing event:', eventDto);

		// Обработка различных типов событий
		if (eventDto.domain === EventSubject.Hit) {
			await this.processHitEvent(eventDto);
		} else if (eventDto.domain === EventSubject.Order) {
			await this.processOrderEvent(eventDto);
		} else if (eventDto.domain === EventSubject.Account) {
			await this.processAccountEvent(eventDto);
		} else {
			await this.processUnhandledEvent(eventDto);
		}

		// Публикация в Redis канал
		// await this.redisService.publish('event_input_channel', JSON.stringify(eventDto));

		return eventDto;
	}

	public async processAccountEvent(eventDto: EventDto): Promise<void> {
		console.log('Processing Account event:', eventDto.payload);

		await this.accountQueue.add('registration', eventDto, {
			removeOnComplete: { count: 100 },
		});
	}

	public async processHitEvent(eventDto: EventDto): Promise<void> {
		console.log('Processing Hit event:', eventDto.payload);

		await this.hitQueue.add('hit', eventDto, {
			removeOnComplete: { count: 100 },
		});
	}

	public async processCallEvent(eventDto: EventDto): Promise<string> {
		console.log('Processing Call event:', eventDto.payload);

		const job = await this.callsQueue.add('call', eventDto, {
			removeOnComplete: { count: 100 },
			attempts: 10,
			backoff: {
				type: 'fixed',
				delay: 30 * 1000,
			},
		});
		return job.id;
	}

	private async processOrderEvent(eventDto: EventDto): Promise<void> {
		console.log('Processing Order event:', eventDto.payload);

		await this.orderQueue.add('ORDER', eventDto, {
			removeOnComplete: { count: 100 },
		});
	}

	public async processOneSEvent(eventDto: EventDto): Promise<boolean> {
		const { type, ...payload } = eventDto;

		try {
			const streamData = {
				eventType: type,
				domain: eventDto.domain,
				payload: payload.payload,
				timestamp: new Date().toISOString(),
			};

			const streamId = await this.redis.xadd(
				this.streamKey,
				'*', // автоматическая генерация ID
				'data',
				JSON.stringify(streamData),
			);

			if (!streamId) {
				throw new Error('Не удалось записать данные в стрим');
			}

			console.log(`Данные записаны в стрим ${this.streamKey} с ID: ${streamId}`);
			return true;
		} catch (error) {
			console.error(`Ошибка записи в стрим: ${error.message}`);
			throw error;
		}
	}

	private async processUnhandledEvent(eventDto: EventDto): Promise<void> {
		console.log('Processing unhandled event:', eventDto.payload);
		const jobData: QueueJobData = {
			eventDto,
			payload: eventDto.payload,
		};

		await this.eventsQueue.add('unhandled', jobData);
	}
}
