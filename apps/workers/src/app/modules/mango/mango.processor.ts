import { Processor, WorkerHost } from '@nestjs/bullmq';
import { InjectQueue } from '@nestjs/bullmq';
import { Job, Queue } from 'bullmq';
import { CALL_JOBS, BULL_QUEUES, BITRIX_JOBS } from '@ets/config';
import { Logger } from '@nestjs/common';
import { CreateRequestContext, EntityManager } from '@mikro-orm/postgresql';
import { CallEntity, AccountEntity } from '@ets/service';

@Processor(BULL_QUEUES.MANGO)
export class MangoProcessor extends WorkerHost {
	private logger = new Logger(MangoProcessor.name);

	constructor(
		private em: EntityManager,
		@InjectQueue(BULL_QUEUES.BITRIX) private bitrixQueue: Queue,
	) {
		super();
	}

	@CreateRequestContext()
	async process(job: Job): Promise<any> {
		this.logger.debug('=== MangoProcessor: job data ===', { name: job.name, data: job.data });

		// Обработка события от Mango
		if (job.name === CALL_JOBS.MANGO_CALL_EVENT) {
			return await this.processMangoCallEvent(job.data);
		}
	}

	/**
	 * Обрабатывает событие звонка от Mango
	 * Ищет звонок в БД за последние 10 минут и сохраняет данные webhook в CallEntity.mango
	 * Также ищет Account по телефону и сохраняет mango + отправляет сделку в Битрикс
	 */
	@CreateRequestContext()
	private async processMangoCallEvent(
		data: Record<string, string>,
	): Promise<{ success: boolean; message: string }> {
		console.log('processMangoCallEvent', data);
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

			if (callEntity) {
				this.logger.log(
					`Found call entity: id=${callEntity.id}, phone=${callEntity.phoneNumber}`,
				);

				// Сохраняем данные Mango в поле mango
				callEntity.mango = data as unknown as Record<string, unknown>;
				// Явно помечаем сущность для сохранения (важно для JSONB полей)
				this.em.persist(callEntity);
				await this.em.flush();

				this.logger.log(
					`Successfully saved Mango data to CallEntity ${callEntity.id}. Mango callId: ${data.callId}`,
				);
			} else {
				this.logger.log(`Call not found for phone ${phone} in last 10 minutes`);
			}

			// Ищем Account по телефону и сохраняем mango
			await this.processMangoForAccount(phone, data);

			return {
				success: true,
				message: `Данные Mango обработаны для телефона ${phone}`,
			};
		} catch (error) {
			this.logger.error('Error processing Mango call event:', error);
			throw error; // Бросаем ошибку чтобы BullMQ повторил попытку
		}
	}

	/**
	 * Обрабатывает событие Mango для Account
	 * Сохраняет данные в Account.mango и отправляет задачу на создание сделки в Битрикс
	 */
	private async processMangoForAccount(
		phone: string,
		data: Record<string, string>,
	): Promise<void> {
		const accountEntity = await this.em.getRepository(AccountEntity).findOne({ phone });

		if (!accountEntity) {
			this.logger.log(`Account not found for phone ${phone}`);
			return;
		}

		this.logger.log(`Found account: id=${accountEntity.id}, phone=${accountEntity.phone}`);

		// Сохраняем данные Mango в поле mango
		accountEntity.mango = data as unknown as Record<string, unknown>;
		await this.em.persistAndFlush(accountEntity);

		this.logger.log(
			`Successfully saved Mango data to AccountEntity ${accountEntity.id}. Mango callId: ${data.callId}`,
		);

		// Отправляем задачу на создание сделки в Битрикс с задержкой 10 минут
		await this.bitrixQueue.add(
			BITRIX_JOBS.CREATE_DEAL_FROM_MANGO_ACCOUNT,
			{ accountId: accountEntity.id },
			{
				removeOnComplete: { count: 100 },
				removeOnFail: { count: 50 },
				attempts: 3,
				backoff: { type: 'exponential', delay: 5000 },
				delay: 10 * 60 * 1000, // 10 минут задержки
			},
		);

		this.logger.log(
			`Scheduled Bitrix deal creation for account ${accountEntity.id} with 10 min delay`,
		);
	}
}
