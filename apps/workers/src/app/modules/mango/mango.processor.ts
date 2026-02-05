import { Processor, WorkerHost } from '@nestjs/bullmq';
import { InjectQueue } from '@nestjs/bullmq';
import { Job, Queue } from 'bullmq';
import { CALL_JOBS, BULL_QUEUES, BITRIX_JOBS } from '@ets/config';
import { Logger } from '@nestjs/common';
import { CreateRequestContext, EntityManager } from '@mikro-orm/postgresql';
import { CallEntity, AccountEntity, BitrixService } from '@ets/service';
import { BitrixMangoUtils } from '../bitrix/utils/bitrix-mango.utils';

@Processor(BULL_QUEUES.MANGO)
export class MangoProcessor extends WorkerHost {
	private logger = new Logger(MangoProcessor.name);

	constructor(
		private em: EntityManager,
		private bitrixService: BitrixService,
		private mangoUtils: BitrixMangoUtils,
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
		if (job.name === CALL_JOBS.MANGO_REQUEST_EVENT) {
			return await this.processMangoRequestEvent(job.data, job);
		}
	}

	/**
	 * Обрабатывает request-событие от Mango (все данные из webhook /event/request-mango).
	 */
	@CreateRequestContext()
	private async processMangoRequestEvent(
		data: Record<string, unknown>,
		job: Job,
	): Promise<{ success: boolean }> {
		await job.log(`[НАЧАЛО] Обработка MANGO_REQUEST_EVENT`);
		this.logger.log('Processing Mango request event:', JSON.stringify(data, null, 2));
		await job.log(`[ДАННЫЕ] ${JSON.stringify(data)}`);
		await job.log(`[ЗАВЕРШЕНО] MANGO_REQUEST_EVENT обработан`);
		return { success: true };
	}

	/**
	 * Обрабатывает событие звонка от Mango
	 * Ищет звонок в БД по полю dateCreate в диапазоне ±10 минут от dateEnd/dateStart из события Mango
	 * и сохраняет данные webhook в CallEntity.mango
	 * Также ищет Account по телефону и сохраняет mango + отправляет сделку в Битрикс
	 */
	@CreateRequestContext()
	private async processMangoCallEvent(
		data: Record<string, string>,
		job: Job,
	): Promise<{ success: boolean; message: string }> {
		await job.log(`[НАЧАЛО] Обработка события Mango call event`);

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

			// Получаем дату из события Mango (dateEnd или dateStart)
			let searchDate: Date | null = null;
			if (data.dateStart) {
				searchDate = new Date(data.dateEnd);
				await job.log(`[ДАТА] Используем dateStart из Mango: ${data.dateStart}`);
			} else if (data.dateEnd) {
				searchDate = new Date(data.dateEnd);
				await job.log(`[ДАТА] Используем dateStart из Mango: ${data.dateEnd}`);
			} else {
				await job.log(
					`[ПРЕДУПРЕЖДЕНИЕ] dateEnd и dateStart отсутствуют в данных, используем текущее время`,
				);
				this.logger.warn(
					'dateEnd и dateStart отсутствуют в данных Mango, используем fallback логику',
				);
				searchDate = new Date();
			}

			// Определяем диапазон поиска: ±10 минут от даты
			const tenMinutesBefore = new Date(searchDate.getTime() - 10 * 60 * 1000);
			const tenMinutesAfter = new Date(searchDate.getTime() + 10 * 60 * 1000);

			await job.log(
				`[БД] Поиск звонка по dateCreate в диапазоне от ${tenMinutesBefore.toISOString()} до ${tenMinutesAfter.toISOString()} (±10 минут)`,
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

				// Если есть dealId в bitrix, обновляем сделку (источник и UTM метки)
				if (callEntity.bitrix?.dealId) {
					await job.log(
						`[BITRIX] Найдена сделка для звонка: dealId=${callEntity.bitrix.dealId}, обновляем источник и UTM метки...`,
					);
					await this.updateDealWithMangoData(callEntity.bitrix.dealId, callEntity, job);
				}
			} else {
				const errorMessage = `Звонок НЕ найден для телефона ${phone} в диапазоне ±10 минут от dateCreate (${searchDate?.toISOString() || 'не указано'}). Попытка ${job.attemptsMade || 0} из ${job.opts?.attempts || 10}`;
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
	 * Сохраняет данные в Account.mango и mangoUtm
	 * Если есть сделка в Bitrix, обновляет UTM-теги в сделке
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

		// Извлекаем UTM-теги и сохраняем в mangoUtm
		const utmData: Record<string, unknown> = {};
		if (data.utmSource) {
			utmData.utmSource = data.utmSource;
		}
		if (data.utmMedium) {
			utmData.utmMedium = data.utmMedium;
		}
		if (data.utmCampaign) {
			utmData.utmCampaign = data.utmCampaign;
		}

		if (Object.keys(utmData).length > 0) {
			accountEntity.mangoUtm = utmData;
			await job.log(`[ACCOUNT] Сохранение UTM-тегов в AccountEntity.mangoUtm...`);
		}

		await job.log(`[ACCOUNT] Сохранение данных Mango в AccountEntity.mango...`);
		await this.em.persistAndFlush(accountEntity);

		await job.log(
			`[ACCOUNT] ✓ Данные Mango сохранены в AccountEntity ${accountEntity.id}. Mango callId: ${data.callId}`,
		);
		this.logger.log(
			`Successfully saved Mango data to AccountEntity ${accountEntity.id}. Mango callId: ${data.callId}`,
		);

		// Если для Account уже есть сделка в Bitrix, обновляем UTM-теги
		if (accountEntity.bitrixInfo?.dealId) {
			await job.log(
				`[BITRIX] Найдена сделка для Account: dealId=${accountEntity.bitrixInfo.dealId}, обновляем UTM-теги...`,
			);
			await this.updateDealWithAccountMangoData(
				accountEntity.bitrixInfo.dealId,
				accountEntity,
				job,
			);
		} else {
			// Если сделки еще нет, отправляем задачу на создание сделки в Битрикс с задержкой 10 минут
			await job.log(
				`[BITRIX] Сделка для Account не найдена, отправка задачи на создание сделки в Битрикс (задержка 10 минут)...`,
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

	/**
	 * Обновляет сделку на основе данных Mango из callEntity.mango: источник и UTM метки
	 */
	private async updateDealWithMangoData(
		dealId: string,
		callEntity: CallEntity,
		job: Job,
	): Promise<void> {
		try {
			// Получаем все поля для обновления из callEntity.mango (источник + UTM метки)
			const updateFields = this.mangoUtils.getDealUpdateFieldsFromMango(callEntity);
			const callTypeValue = updateFields.UF_CRM_1765188062323 as number;

			await job.log(
				`[BITRIX] Обновление сделки ${dealId}: источник=${callTypeValue}, UTM полей=${Object.keys(updateFields).filter(k => k.startsWith('UTM_')).length}`,
			);
			await this.bitrixService.updateDeal(dealId, {
				fields: updateFields,
			});
			await job.log(
				`[BITRIX] ✓ Сделка ${dealId} обновлена: источник=${callTypeValue}, UTM метки=${updateFields.UTM_SOURCE || 'нет'}, ${updateFields.UTM_MEDIUM || 'нет'}, ${updateFields.UTM_CAMPAIGN || 'нет'}`,
			);
			this.logger.log(`Updated deal ${dealId} with source ${callTypeValue} and UTM tags`);
		} catch (error) {
			await job.log(`[BITRIX] ОШИБКА обновления сделки ${dealId}: ${error.message}`);
			this.logger.error(`Error updating deal ${dealId}:`, error);
			// Не бросаем ошибку, чтобы не прервать обработку
		}
	}

	/**
	 * Обновляет сделку на основе данных Mango из Account.mangoUtm: UTM метки
	 */
	private async updateDealWithAccountMangoData(
		dealId: string,
		accountEntity: AccountEntity,
		job: Job,
	): Promise<void> {
		try {
			const utmFields: Record<string, string> = {};
			const mangoUtm = accountEntity.mangoUtm as Record<string, string> | null | undefined;

			if (mangoUtm) {
				if (mangoUtm.utmSource) {
					utmFields.UTM_SOURCE = mangoUtm.utmSource;
				}
				if (mangoUtm.utmMedium) {
					utmFields.UTM_MEDIUM = mangoUtm.utmMedium;
				}
				if (mangoUtm.utmCampaign) {
					utmFields.UTM_CAMPAIGN = mangoUtm.utmCampaign;
				}
			}

			if (Object.keys(utmFields).length === 0) {
				await job.log(`[BITRIX] Нет UTM-тегов для обновления сделки ${dealId}`);
				return;
			}

			await job.log(
				`[BITRIX] Обновление сделки ${dealId} с UTM-тегами: ${Object.keys(utmFields).join(', ')}`,
			);
			await this.bitrixService.updateDeal(dealId, {
				fields: utmFields,
			});
			await job.log(
				`[BITRIX] ✓ Сделка ${dealId} обновлена с UTM-тегами: ${utmFields.UTM_SOURCE || 'нет'}, ${utmFields.UTM_MEDIUM || 'нет'}, ${utmFields.UTM_CAMPAIGN || 'нет'}`,
			);
			this.logger.log(`Updated deal ${dealId} with UTM tags from Account`);
		} catch (error) {
			await job.log(`[BITRIX] ОШИБКА обновления сделки ${dealId}: ${error.message}`);
			this.logger.error(`Error updating deal ${dealId}:`, error);
			// Не бросаем ошибку, чтобы не прервать обработку
		}
	}
}
