import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { BULL_QUEUES, BITRIX_JOBS } from '@ets/config';
import { EventDto } from '../app/api/integrations/dto/event.dto';
import { OneSDocumentsType } from '@ets/types';
import { EventSubject } from './event-subject.enum';

// Типы для стандартизации структуры задач
interface QueueJobData {
	eventDto: EventDto;
	payload?: any;
}

@Injectable()
export class EventService {
	constructor(
		@InjectQueue(BULL_QUEUES.Events) private eventsQueue: Queue,
		@InjectQueue(BULL_QUEUES.HIT) private hitQueue: Queue,
		@InjectQueue(BULL_QUEUES.CALLS) private callsQueue: Queue,
		@InjectQueue(BULL_QUEUES.ACCOUNT) private accountQueue: Queue,
		@InjectQueue(BULL_QUEUES.ORDERS) private orderQueue: Queue,
		@InjectQueue(BULL_QUEUES.ONE_S) private oneSQueue: Queue,
		@InjectQueue(BULL_QUEUES.BITRIX) private bitrixQueue: Queue,
	) {}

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

		// Отправляем задачу в Битрикс для создания сделки с категорией 1
		// Извлекаем accountId из payload (структура: eventDto.payload.accountId)
		// email и phone будут получены в BitrixProcessor из БД по accountId
		const accountId = eventDto.payload?.accountId;
		if (accountId) {
			await this.bitrixQueue.add(
				BITRIX_JOBS.CREATE_LEAD_FROM_REGISTRATION,
				{
					accountId: accountId,
				},
				{
					removeOnComplete: { count: 100 },
					attempts: 3,
					backoff: { type: 'exponential', delay: 5000 },
				},
			);
			console.log(`Bitrix deal creation task added for account ${accountId}`);
		} else {
			console.warn(
				`Cannot create Bitrix deal: accountId not found in payload. Payload:`,
				eventDto.payload,
			);
		}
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
		await this.oneSQueue.add(eventDto.type, eventDto, {
			removeOnComplete: { count: 150 },
			removeOnFail: { count: 100 },
			attempts: 5,
			backoff: {
				type: 'exponential',
				delay: 30000,
			},
		});
		return true;
	}

	/**
	 * Обработка события 'ka' из 1С с документами
	 * @param documents - Массив документов из 1С
	 * @returns true при успешной постановке в очередь
	 */
	public async processOneSKaEvent(documents: OneSDocumentsType): Promise<boolean> {
		await this.oneSQueue.add(
			'ka',
			{ items: documents },
			{
				removeOnComplete: { count: 150 },
				removeOnFail: { count: 100 },
				attempts: 5,
				backoff: {
					type: 'exponential',
					delay: 30000,
				},
			},
		);
		return true;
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
