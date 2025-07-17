import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { BULL_QUEUES } from '@ets/config';
import { EventDto, EventSubject } from '@ets/service';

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
		@InjectQueue(BULL_QUEUES.Calls) private callsQueue: Queue,
		@InjectQueue(BULL_QUEUES.BITRIX) private bitrixQueue: Queue,
		@InjectQueue(BULL_QUEUES.REALIZATIONS) private realizationsQueue: Queue,
		@InjectQueue(BULL_QUEUES.TRANSCRIBE) private transcribeQueue: Queue,
		@InjectQueue(BULL_QUEUES.OTHER) private otherQueue: Queue,
	) {}

	async processEvent(eventDto: EventDto): Promise<EventDto> {
		console.log('Processing event:', eventDto);

		// Обработка различных типов событий
		if (eventDto.domain === EventSubject.Hit) {
			await this.processHitEvent(eventDto);
		}
		//  else if (eventDto.domain === EventSubject.Call) {
		// 	await this.processCallEvent(eventDto);
		// }
		else if (eventDto.domain === EventSubject.RequestCallback) {
			await this.processRequestCallbackEvent(eventDto);
		} else if (eventDto.domain === EventSubject.Realization) {
			await this.processRealizationEvent(eventDto);
		} else if (eventDto.domain === EventSubject.Transcribe) {
			await this.processTranscribeEvent(eventDto);
		} else if (eventDto.domain === EventSubject.Order) {
			await this.processOrderEvent(eventDto);
		} else if (eventDto.domain === EventSubject.Zabbix) {
			await this.processZabbixEvent(eventDto);
		} else {
			await this.processUnhandledEvent(eventDto);
		}

		// Публикация в Redis канал
		// await this.redisService.publish('event_input_channel', JSON.stringify(eventDto));

		return eventDto;
	}

	public async processHitEvent(eventDto: EventDto): Promise<void> {
		console.log('Processing Hit event:', eventDto.payload);
		const jobData: QueueJobData = { eventDto };

		await this.eventsQueue.add('hit', jobData, {
			removeOnComplete: {
				age: 3600 * 24 * 3,
			},
		});
	}

	public async processCallEvent(eventDto: EventDto): Promise<void> {
		console.log('Processing Call event:', eventDto.payload);

		await this.callsQueue.add('call', eventDto, {
			removeOnComplete: { count: 100 },
			attempts: 10,
			backoff: {
				type: 'fixed',
				delay: 30 * 1000,
			},
		});
	}

	private async processRequestCallbackEvent(eventDto: EventDto): Promise<void> {
		console.log('Processing RequestCallback event:', eventDto.payload);
		const jobData: QueueJobData = {
			eventDto,
			payload: eventDto.payload,
		};

		await this.bitrixQueue.add('requestCallback', jobData);
	}

	private async processRealizationEvent(eventDto: EventDto): Promise<void> {
		console.log('Processing Realization event:', eventDto.payload);
		if (eventDto.payload.document === EventSubject.Realization) {
			const jobData: QueueJobData = { eventDto };

			await this.realizationsQueue.add('realization', jobData, {
				removeOnComplete: { age: 3600 * 24 },
				attempts: 10,
				backoff: {
					type: 'exponential',
					delay: 1000 * 10 * 60,
				},
			});
		}
	}

	private async processTranscribeEvent(eventDto: EventDto): Promise<void> {
		console.log('Processing Transcribe event:', eventDto.payload);
		const jobData: QueueJobData = {
			eventDto,
			payload: eventDto.payload,
		};

		await this.transcribeQueue.add('transcribe', jobData);
	}

	private async processOrderEvent(eventDto: EventDto): Promise<void> {
		console.log('Processing Order event:', eventDto.payload);
		const jobData: QueueJobData = { eventDto };

		await this.eventsQueue.add('order', jobData, {
			removeOnComplete: {
				age: 3600 * 24 * 30,
			},
		});
	}

	private async processZabbixEvent(eventDto: EventDto): Promise<void> {
		console.log('Processing Zabbix event:', eventDto.payload);
		const jobData: QueueJobData = { eventDto };

		await this.eventsQueue.add('zabbix', jobData, {
			removeOnComplete: {
				age: 3600 * 24 * 30,
			},
		});
	}

	private async processUnhandledEvent(eventDto: EventDto): Promise<void> {
		console.log('Processing unhandled event:', eventDto.payload);
		const jobData: QueueJobData = {
			eventDto,
			payload: eventDto.payload,
		};

		await this.otherQueue.add('unhandled', jobData);
	}
}
