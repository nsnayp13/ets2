import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { BULL_QUEUES, BITRIX_JOBS, CALL_JOBS, isExcludedPhoneNumber } from '@ets/config';
import { Logger } from '@nestjs/common';
import { CreateRequestContext, EntityManager } from '@mikro-orm/postgresql';
import {
	CallEntity,
	LEAD_STATUS,
	LeadEntity,
	LeadService,
	CallService,
	WinterraAIService,
	ContactPhoneEntity,
	AccountEntity,
} from '@ets/service';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Processor(BULL_QUEUES.CALLS)
export class CallProcessor extends WorkerHost {
	private logger = new Logger(CallProcessor.name);

	constructor(
		private em: EntityManager,
		private leadService: LeadService,
		private callService: CallService,
		private winterraAIService: WinterraAIService,
		@InjectQueue(BULL_QUEUES.BITRIX) private bitrixQueue: Queue,
		@InjectQueue(BULL_QUEUES.CALLS) private callsQueue: Queue,
	) {
		super();
	}

	@CreateRequestContext()
	async process(job: Job): Promise<any> {
		this.logger.debug('=== CallProcessor: job data ===', { name: job.name, data: job.data });

		// Обработка задачи на получение транскрибации
		if (job.name === CALL_JOBS.FETCH_WINTERRA_TRANSCRIPT) {
			return await this.fetchWinterraTranscript(job.data);
		}

		// Обработка события от Mango
		if (job.name === CALL_JOBS.MANGO_CALL_EVENT) {
			return await this.processMangoCallEvent(job.data);
		}

		const jobData = job.data;
		const eventDto = jobData.eventDto;
		const payload = jobData.payload || eventDto?.payload;

		if (jobData.type === 'mango-event') {
			//return this.mangoEventProcess(job);
		} else if (jobData.type === 'megafon') {
			this.logger.debug('=== CallProcessor: calling processMegafonCall ===');
			const result = await this.callService.processMegafonCall(payload);
			this.logger.debug('=== CallProcessor: processMegafonCall completed ===');
			// Проверяем условия для создания сделки
			await this.checkAndCreateDealForUnknownPhone(result);

			// Перезагружаем call из БД, чтобы получить обновленный winterraTaskId
			const call = await this.em.getRepository(CallEntity).findOne({ id: result.id });
			await this.scheduleTranscriptFetch(call);
			return result;
		} else if (jobData.type === 'asterisk') {
			this.logger.debug('=== CallProcessor: calling processAsteriskCall ===');
			const result = await this.callService.processAsteriskCall(payload);
			this.logger.debug('=== CallProcessor: processAsteriskCall completed ===');

			// Если звонок на ext 705 (заказ обратного звонка), отправляем в Bitrix
			if (result && Number(result.ext) === 705 && result.phoneNumber) {
				this.logger.log(
					`Call to ext 705 detected, sending to Bitrix: ${result.phoneNumber}`,
				);
				await this.bitrixQueue.add(
					BITRIX_JOBS.CREATE_DEAL_FROM_CALLBACK_REQUEST,
					{
						phone: result.phoneNumber,
						callId: result.id,
						ext: result.ext,
						incoming: result.incoming,
						duration: result.duration,
						dateCreate: result.dateCreate?.toISOString(),
						payload: payload,
					},
					{
						removeOnComplete: { count: 100 },
						removeOnFail: { count: 50 },
						attempts: 3,
						backoff: { type: 'exponential', delay: 5000 },
					},
				);
			}

			// Проверяем условия для создания сделки
			await this.checkAndCreateDealForUnknownPhone(result);

			// Перезагружаем call из БД, чтобы получить обновленный winterraTaskId
			const call = await this.em.getRepository(CallEntity).findOne({ id: result.id });
			await this.scheduleTranscriptFetch(call);
			return result;
		}
	}

	async processCallEvent(job: Job) {
		const { eventDto } = job.data;
		console.log('Processing standard call event:', eventDto);
		return { processed: true, eventId: eventDto.id };
	}

	async mangoEventProcess(job: Job) {
		const { callerNumber, utmSource, utmMedium, city } = job.data;
		let { dateStart } = job.data;
		dateStart = new Date(dateStart);
		const dateAfter = new Date(dateStart);
		dateAfter.setHours(dateStart.getHours() - 4);
		const call = await this.em.getRepository(CallEntity).findOne({
			phoneNumber: callerNumber,
			dc: { $gte: dateStart },
		} as any);
		if (call) {
			const utm = `${utmSource}|${utmMedium}`;
			call.utm = utm;
			await this.em.persistAndFlush(call);
			const existLead = await this.em
				.getRepository(LeadEntity)
				.findOne({ phone: callerNumber });
			if (!existLead) {
				const lead = await this.leadService.create({
					userId: call?.user?.id ?? 5,
					status: LEAD_STATUS.NEW,
					utm: utm,
					phone: callerNumber,
					region: city,
					description: `Звонок по телефону указанному на сайте`,
				});
				return { callId: call?.id, leadId: lead?.id };
			}
			return { callId: call?.id, new: true };
		}
		return 'call not found';
	}

	/**
	 * Обрабатывает событие звонка от Mango
	 * Ищет звонок в БД за последние 10 минут и сохраняет данные webhook в CallEntity.mango
	 */
	@CreateRequestContext()
	private async processMangoCallEvent(
		data: Record<string, string>,
	): Promise<{ success: boolean; message: string }> {
		try {
			const phoneRaw = data.callerNumber || data.number;
			if (!phoneRaw) {
				const message = 'Отсутствует номер телефона в webhook от Mango';
				this.logger.warn(message);
				throw new Error(message);
			}

			// Форматируем номер (удаляем все кроме цифр)
			const phone = phoneRaw.replace(/\D/g, '');
			this.logger.log(`Processing Mango event for phone: ${phone}`);

			// Ищем звонок за последние 10 минут
			const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
			const callEntity = await this.em.getRepository(CallEntity).findOne(
				{
					phoneNumber: phone,
					dateCreate: { $gte: tenMinutesAgo },
				},
				{
					orderBy: { dateCreate: 'DESC' },
				},
			);

			if (!callEntity) {
				const message = `Звонок по номеру ${phone} не найден за последние 10 минут`;
				this.logger.warn(message);
				throw new Error(message);
			}

			this.logger.log(
				`Found call entity: id=${callEntity.id}, phone=${callEntity.phoneNumber}`,
			);

			// Сохраняем данные Mango в поле mango
			callEntity.mango = data as unknown as Record<string, unknown>;
			await this.em.persistAndFlush(callEntity);

			this.logger.log(
				`Successfully saved Mango data to CallEntity ${callEntity.id}. Mango callId: ${data.callId}`,
			);

			return {
				success: true,
				message: `Данные Mango сохранены для звонка ${callEntity.id}`,
			};
		} catch (error) {
			this.logger.error('Error processing Mango call event:', error);
			throw error; // Бросаем ошибку чтобы BullMQ повторил попытку
		}
	}

	/**
	 * Проверяет условия и создает сделку для неизвестного номера
	 */
	private async checkAndCreateDealForUnknownPhone(result: CallEntity): Promise<void> {
		if (!result || !result.phoneNumber) {
			return;
		}

		// Проверка 1: Номер НЕ является одним из наших
		if (isExcludedPhoneNumber(result.phoneNumber)) {
			this.logger.log(
				`Phone ${result.phoneNumber} is in excluded list, skipping deal creation`,
			);
			return;
		}

		// Проверка 2: Номер НЕ связан с ContactPerson
		const contactPhone = await this.em.getRepository(ContactPhoneEntity).findOne({
			phoneNumber: result.phoneNumber,
		});

		if (contactPhone) {
			this.logger.log(
				`Phone ${result.phoneNumber} is linked to ContactPerson, skipping deal creation`,
			);
			return;
		}

		// Проверка 3: Номер НЕ связан с Account
		const account = await this.em.getRepository(AccountEntity).findOne({
			phone: result.phoneNumber,
		});

		if (account) {
			this.logger.log(
				`Phone ${result.phoneNumber} is linked to Account, skipping deal creation`,
			);
			return;
		}

		// Все условия совпали - отправляем в Bitrix
		this.logger.log(
			`Call ${result.id} matches conditions, sending to Bitrix for deal creation`,
		);

		await this.bitrixQueue.add(
			BITRIX_JOBS.CREATE_DEAL_UNKNOWN_PHONE,
			{ callId: result.id },
			{
				removeOnComplete: { count: 100 },
				removeOnFail: { count: 50 },
				attempts: 3,
				backoff: { type: 'exponential', delay: 5000 },
				delay: 10 * 60 * 1000, // 10 минут задержки
			},
		);
	}

	/**
	 * Ставит задачу на получение транскрибации через 30 минут, если у звонка есть winterraTaskId
	 */
	private async scheduleTranscriptFetch(call: CallEntity | null): Promise<void> {
		if (!call || !call.winterraTaskId) {
			return;
		}

		try {
			await this.callsQueue.add(
				CALL_JOBS.FETCH_WINTERRA_TRANSCRIPT,
				{
					callId: call.id,
					taskId: call.winterraTaskId,
				},
				{
					delay: 30 * 60 * 1000, // 30 минут
					removeOnComplete: { count: 100 },
					removeOnFail: { count: 50 },
					attempts: 3,
					backoff: { type: 'exponential', delay: 5000 },
				},
			);
			this.logger.log(
				`Задача на получение транскрибации поставлена для звонка ${call.id}, taskId: ${call.winterraTaskId}`,
			);
		} catch (error) {
			this.logger.error(
				`Ошибка постановки задачи на получение транскрибации для звонка ${call.id}:`,
				error,
			);
		}
	}

	/**
	 * Получает транскрибацию от WinterraAI и сохраняет в call.transcribe
	 */
	@CreateRequestContext()
	private async fetchWinterraTranscript(data: { callId: string; taskId: string }): Promise<void> {
		const { callId, taskId } = data;

		try {
			this.logger.log(`Получение транскрибации для звонка ${callId}, taskId: ${taskId}`);

			const taskResponse = await this.winterraAIService.getTask(taskId);

			if (!taskResponse.success || !taskResponse.data) {
				this.logger.warn(
					`Неуспешный ответ от WinterraAI для задачи ${taskId}:`,
					taskResponse,
				);
				return;
			}

			const transcript = taskResponse.data.result?.transcript;

			if (!transcript) {
				this.logger.warn(
					`Транскрибация не найдена в ответе для задачи ${taskId}. Статус: ${taskResponse.data.status}`,
				);
				return;
			}

			const call = await this.em.getRepository(CallEntity).findOne({ id: callId });

			if (!call) {
				this.logger.warn(`Звонок ${callId} не найден`);
				return;
			}

			call.transcribe = transcript;
			await this.em.persistAndFlush(call);

			this.logger.log(
				`Транскрибация успешно сохранена для звонка ${callId}, длина: ${transcript.length} символов`,
			);
		} catch (error) {
			this.logger.error(
				`Ошибка получения транскрибации для звонка ${callId}, taskId: ${taskId}:`,
				error,
			);
			throw error;
		}
	}
}
