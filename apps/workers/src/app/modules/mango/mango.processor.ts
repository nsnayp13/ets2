import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { CALL_JOBS, BULL_QUEUES } from '@ets/config';
import { Logger } from '@nestjs/common';
import { CreateRequestContext, EntityManager } from '@mikro-orm/postgresql';
import { CallEntity } from '@ets/service';

@Processor(BULL_QUEUES.MANGO)
export class MangoProcessor extends WorkerHost {
	private logger = new Logger(MangoProcessor.name);

	constructor(private em: EntityManager) {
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
}
