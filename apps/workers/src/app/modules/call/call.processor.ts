import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import {
	BULL_QUEUES,
	BITRIX_JOBS,
	WINTERRA_JOBS,
	isExcludedPhoneNumber,
	isInternalPhoneNumber,
} from '@ets/config';
import { Logger } from '@nestjs/common';
import { CreateRequestContext, EntityManager } from '@mikro-orm/postgresql';
import {
	CallEntity,
	LEAD_STATUS,
	LeadEntity,
	LeadService,
	CallService,
	ContactPhoneEntity,
	AccountEntity,
	RoleEntity,
	UserEntity,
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
		@InjectQueue(BULL_QUEUES.BITRIX) private bitrixQueue: Queue,
		@InjectQueue(BULL_QUEUES.WINTERRA) private winterraQueue: Queue,
	) {
		super();
	}

	@CreateRequestContext()
	async process(job: Job): Promise<any> {
		await job.log(`[НАЧАЛО] Обработка задачи CallProcessor: ${job.name}`);
		await job.log(`[ДАННЫЕ] Job data: ${JSON.stringify(job.data, null, 2)}`);

		const jobData = job.data;
		const eventDto = jobData.eventDto;
		const payload = jobData.payload || eventDto?.payload;

		if (jobData.type === 'mango-event') {
			//return this.mangoEventProcess(job);
		} else if (jobData.type === 'megafon') {
			await job.log(`[MEGAFON] Начало обработки звонка Megafon`);
			const result = await this.callService.processMegafonCall(payload);
			await job.log(
				`[MEGAFON] ✓ Звонок обработан: id=${result.id}, phone=${result.phoneNumber}`,
			);
			// Проверяем условия для создания сделки
			await this.checkAndCreateDealForUnknownPhone(result, job);

			// Перезагружаем call из БД, чтобы получить обновленный winterraTaskId
			const call = await this.em.getRepository(CallEntity).findOne({ id: result.id });
			await this.scheduleTranscriptFetch(call, job);
			await job.log(`[ЗАВЕРШЕНО] ✓ Обработка звонка Megafon завершена`);
			return result;
		} else if (jobData.type === 'asterisk') {
			await job.log(`[ASTERISK] Начало обработки звонка Asterisk`);
			const result = await this.callService.processAsteriskCall(payload);
			await job.log(
				`[ASTERISK] ✓ Звонок обработан: id=${result.id}, phone=${result.phoneNumber}, ext=${result.ext}`,
			);

			// Если звонок на ext 755 (заказ обратного звонка), отправляем в Bitrix
			if (result && Number(result.ext) === 755 && result.phoneNumber) {
				// Проверяем, что номер не внутренний (меньше 11 цифр)
				if (isInternalPhoneNumber(result.phoneNumber)) {
					await job.log(
						`[CALLBACK] Пропуск: номер ${result.phoneNumber} внутренний, пропускаем Bitrix`,
					);
				} else if (!result.user) {
					await job.log(
						`[CALLBACK] Пропуск: у звонка нет пользователя, пропускаем Bitrix`,
					);
				} else {
					// Проверяем роль менеджер
					const hasManagerRole = await this.checkUserHasManagerRole(result.user.id);
					if (!hasManagerRole) {
						await job.log(
							`[CALLBACK] Пропуск: пользователь ${result.user.id} не имеет роль менеджер`,
						);
					} else {
						await job.log(
							`[CALLBACK] ✓ Обнаружен звонок на ext 755, отправка в Bitrix: ${result.phoneNumber}`,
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
						await job.log(`[CALLBACK] ✓ Задача отправлена в очередь Bitrix`);
					}
				}
			}

			// Проверяем условия для создания сделки
			await this.checkAndCreateDealForUnknownPhone(result, job);

			// Перезагружаем call из БД, чтобы получить обновленный winterraTaskId
			const call = await this.em.getRepository(CallEntity).findOne({ id: result.id });
			await this.scheduleTranscriptFetch(call, job);
			await job.log(`[ЗАВЕРШЕНО] ✓ Обработка звонка Asterisk завершена`);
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
	 * Проверяет условия и создает сделку для неизвестного номера
	 */
	private async checkAndCreateDealForUnknownPhone(result: CallEntity, job: Job): Promise<void> {
		if (!result || !result.phoneNumber) {
			return;
		}

		await job.log(
			`[DEAL_CHECK] Проверка условий для создания сделки: phone=${result.phoneNumber}`,
		);

		// Проверка 0: У пользователя звонка должна быть роль "менеджер"
		if (!result.user) {
			await job.log(`[DEAL_CHECK] Пропуск: у звонка ${result.id} нет пользователя`);
			return;
		}

		const hasManagerRole = await this.checkUserHasManagerRole(result.user.id);
		if (!hasManagerRole) {
			await job.log(
				`[DEAL_CHECK] Пропуск: пользователь ${result.user.id} не имеет роль менеджер`,
			);
			return;
		}

		// Проверка 1: Номер НЕ является внутренним (меньше 11 цифр)
		if (isInternalPhoneNumber(result.phoneNumber)) {
			await job.log(
				`[DEAL_CHECK] Пропуск: номер ${result.phoneNumber} внутренний (меньше 11 цифр)`,
			);
			return;
		}

		// Проверка 2: Номер НЕ является одним из наших
		if (isExcludedPhoneNumber(result.phoneNumber)) {
			await job.log(`[DEAL_CHECK] Пропуск: номер ${result.phoneNumber} в списке исключений`);
			return;
		}

		// Проверка 3: Номер НЕ связан с ContactPerson
		const contactPhone = await this.em.getRepository(ContactPhoneEntity).findOne({
			phoneNumber: result.phoneNumber,
		});

		if (contactPhone) {
			await job.log(
				`[DEAL_CHECK] Пропуск: номер ${result.phoneNumber} связан с ContactPerson`,
			);
			return;
		}

		// Проверка 4: Номер НЕ связан с Account
		const account = await this.em.getRepository(AccountEntity).findOne({
			phone: result.phoneNumber,
		});

		if (account) {
			await job.log(`[DEAL_CHECK] Пропуск: номер ${result.phoneNumber} связан с Account`);
			return;
		}

		// Проверка 5: Номер НЕ связан с User.phoneWork
		const user = await this.em.getRepository(UserEntity).findOne({
			phoneWork: result.phoneNumber,
		});

		if (user) {
			await job.log(
				`[DEAL_CHECK] Пропуск: номер ${result.phoneNumber} связан с User.phoneWork`,
			);
			return;
		}

		// Все условия совпали - отправляем в Bitrix
		await job.log(
			`[DEAL_CHECK] ✓ Все условия выполнены, отправка в Bitrix для создания сделки (задержка 10 минут)`,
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

		await job.log(`[DEAL_CHECK] ✓ Задача отправлена в очередь Bitrix`);
	}

	/**
	 * Ставит задачу на получение транскрибации через 30 минут, если у звонка есть winterraTaskId
	 */
	private async scheduleTranscriptFetch(call: CallEntity | null, job: Job): Promise<void> {
		if (!call || !call.winterraTaskId) {
			return;
		}

		try {
			await job.log(
				`[WINTERRA] Постановка задачи на получение транскрибации (задержка 30 минут): callId=${call.id}, taskId=${call.winterraTaskId}`,
			);
			await this.winterraQueue.add(
				WINTERRA_JOBS.FETCH_WINTERRA_TRANSCRIPT,
				{
					callId: call.id,
					taskId: call.winterraTaskId,
				},
				{
					delay: 30 * 60 * 1000, // 30 минут
					removeOnComplete: { count: 100 },
					removeOnFail: { count: 50 },
					attempts: 10, // Максимум 10 попыток
					backoff: { type: 'fixed', delay: 30 * 60 * 1000 }, // Каждые 30 минут
				},
			);
			await job.log(
				`[WINTERRA] ✓ Задача на получение транскрибации поставлена в очередь WINTERRA`,
			);
		} catch (error) {
			await job.log(
				`[WINTERRA] ОШИБКА постановки задачи на получение транскрибации для звонка ${call.id}: ${error.message}`,
			);
			this.logger.error(
				`Ошибка постановки задачи на получение транскрибации для звонка ${call.id}:`,
				error,
			);
		}
	}

	/**
	 * Проверяет, есть ли у пользователя роль "менеджер"
	 * Роли проверяются в модуле с id=5
	 */
	private async checkUserHasManagerRole(userId: number): Promise<boolean> {
		const MANAGER_ROLE_VARIANTS = ['manager', 'менеджер'];

		const roles = await this.em.getRepository(RoleEntity).find({
			module: { id: 5 },
			users: userId,
		});

		return roles.some(role => {
			const name = (role.name ?? '').trim().toLowerCase();
			const title = (role.title ?? '').trim().toLowerCase();
			return MANAGER_ROLE_VARIANTS.some(v => name === v || title === v);
		});
	}
}
