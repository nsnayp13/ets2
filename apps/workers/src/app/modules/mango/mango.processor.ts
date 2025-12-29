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
			return await this.processMangoCallEvent(job.data, job);
		}
	}

	/**
	 * Обрабатывает событие звонка от Mango
	 * Ищет звонок в БД в диапазоне ±10 минут от dateEnd из события Mango (конвертируется из UTC в московское время)
	 * и сохраняет данные webhook в CallEntity.mango
	 * Также ищет Account по телефону и сохраняет mango + отправляет сделку в Битрикс
	 */
	@CreateRequestContext()
	private async processMangoCallEvent(
		data: Record<string, string>,
		job: Job,
	): Promise<{ success: boolean; message: string }> {
		await job.log(`[НАЧАЛО] Обработка события Mango call event`);
		await job.log(`[ДАННЫЕ] Получены данные: ${JSON.stringify(data, null, 2)}`);

		try {
			const phoneRaw = data.callerNumber || data.number;
			if (!phoneRaw) {
				const message = 'Отсутствует номер телефона в webhook от Mango';
				await job.log(`[ОШИБКА] ${message}`);
				this.logger.warn(message);
				throw new Error(message);
			}

			// Форматируем номер (удаляем все кроме цифр)
			const phone = phoneRaw.replace(/\D/g, '');
			await job.log(`[ТЕЛЕФОН] Обработка события для телефона: ${phoneRaw} → ${phone}`);
			this.logger.log(`Processing Mango event for phone: ${phone}`);

			// Получаем dateEnd из события Mango и конвертируем из UTC в московское время
			let dateEndMsk: Date | null = null;
			if (data.dateEnd) {
				// dateEnd приходит в формате UTC: "2025-12-26T07:05:21.000Z"
				const dateEndUtc = new Date(data.dateEnd);
				// Конвертируем в московское время (UTC+3): добавляем 3 часа
				dateEndMsk = new Date(dateEndUtc.getTime());
				await job.log(
					`[ДАТА] dateEnd из Mango (UTC): ${data.dateEnd} → Московское время: ${dateEndMsk.toISOString().replace('Z', '')}`,
				);
			} else {
				await job.log(
					`[ПРЕДУПРЕЖДЕНИЕ] dateEnd отсутствует в данных, используем текущее время минус 10 минут`,
				);
				this.logger.warn('dateEnd отсутствует в данных Mango, используем fallback логику');
			}

			// Определяем диапазон поиска: ±10 минут от dateEnd (или от текущего времени, если dateEnd нет)
			const searchDate = dateEndMsk || new Date();
			const tenMinutesBefore = new Date(searchDate.getTime() - 10 * 60 * 1000);
			const tenMinutesAfter = new Date(searchDate.getTime() + 10 * 60 * 1000);

			await job.log(
				`[БД] Поиск звонка в диапазоне от ${tenMinutesBefore.toISOString().replace('Z', '')} до ${tenMinutesAfter.toISOString().replace('Z', '')} (±10 минут от dateEnd)`,
			);

			const callEntity = await this.em.getRepository(CallEntity).findOne(
				{
					phoneNumber: phone,
					dateCreate: {
						$gte: tenMinutesBefore,
						$lte: tenMinutesAfter,
					},
				},
				{
					orderBy: { dateCreate: 'DESC' },
				},
			);

			if (callEntity) {
				await job.log(
					`[БД] ✓ Найден звонок: id=${callEntity.id}, phone=${callEntity.phoneNumber}`,
				);
				this.logger.log(
					`Found call entity: id=${callEntity.id}, phone=${callEntity.phoneNumber}`,
				);

				// Сохраняем данные Mango в поле mango
				callEntity.mango = data as unknown as Record<string, unknown>;
				await job.log(`[БД] Сохранение данных Mango в CallEntity.mango...`);
				// Явно помечаем сущность для сохранения (важно для JSONB полей)
				this.em.persist(callEntity);
				await this.em.flush();

				await job.log(
					`[БД] ✓ Данные Mango сохранены в CallEntity ${callEntity.id}. Mango callId: ${data.callId}`,
				);
				this.logger.log(
					`Successfully saved Mango data to CallEntity ${callEntity.id}. Mango callId: ${data.callId}`,
				);
			} else {
				const errorMessage = `Звонок НЕ найден для телефона ${phone} в диапазоне ±10 минут от dateEnd (${dateEndMsk?.toISOString() || 'не указано'}). Попытка ${job.attemptsMade || 0} из ${job.opts?.attempts || 10}`;
				await job.log(`[ОШИБКА] ${errorMessage}`);
				this.logger.warn(
					`Call not found for phone ${phone}. Attempt ${job.attemptsMade || 0} of ${job.opts?.attempts || 10}`,
				);
				throw new Error(errorMessage);
			}

			// Ищем Account по телефону и сохраняем mango
			await job.log(`[ACCOUNT] Поиск Account по телефону ${phone}...`);
			await this.processMangoForAccount(phone, data, job);

			const result = {
				success: true,
				message: `Данные Mango обработаны для телефона ${phone}`,
			};
			await job.log(`[ЗАВЕРШЕНО] ✓ ${result.message}`);
			return result;
		} catch (error) {
			await job.log(`[ОШИБКА] ${error.message}`);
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
		job: Job,
	): Promise<void> {
		const accountEntity = await this.em.getRepository(AccountEntity).findOne({ phone });

		if (!accountEntity) {
			await job.log(`[ACCOUNT] Account НЕ найден для телефона ${phone}`);
			this.logger.log(`Account not found for phone ${phone}`);
			return;
		}

		await job.log(
			`[ACCOUNT] ✓ Найден Account: id=${accountEntity.id}, phone=${accountEntity.phone}`,
		);
		this.logger.log(`Found account: id=${accountEntity.id}, phone=${accountEntity.phone}`);

		// Сохраняем данные Mango в поле mango
		accountEntity.mango = data as unknown as Record<string, unknown>;
		await job.log(`[ACCOUNT] Сохранение данных Mango в AccountEntity.mango...`);
		await this.em.persistAndFlush(accountEntity);

		await job.log(
			`[ACCOUNT] ✓ Данные Mango сохранены в AccountEntity ${accountEntity.id}. Mango callId: ${data.callId}`,
		);
		this.logger.log(
			`Successfully saved Mango data to AccountEntity ${accountEntity.id}. Mango callId: ${data.callId}`,
		);

		// Отправляем задачу на создание сделки в Битрикс с задержкой 10 минут
		await job.log(
			`[BITRIX] Отправка задачи на создание сделки в Битрикс (задержка 10 минут)...`,
		);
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

		await job.log(
			`[BITRIX] ✓ Задача на создание сделки отправлена для Account ${accountEntity.id} (задержка 10 минут)`,
		);
		this.logger.log(
			`Scheduled Bitrix deal creation for account ${accountEntity.id} with 10 min delay`,
		);
	}
}
