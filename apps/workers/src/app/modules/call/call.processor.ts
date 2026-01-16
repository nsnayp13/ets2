import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import {
	BULL_QUEUES,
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
import { BitrixCallHandlerService } from '../bitrix/services/bitrix-call-handler.service';

@Processor(BULL_QUEUES.CALLS)
export class CallProcessor extends WorkerHost {
	private logger = new Logger(CallProcessor.name);

	constructor(
		private em: EntityManager,
		private leadService: LeadService,
		private callService: CallService,
		private bitrixCallHandler: BitrixCallHandlerService,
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

			// Пропускаем внутренние номера - не отправляем ни в Bitrix, ни как сделки
			if (result.phoneNumber && isInternalPhoneNumber(result.phoneNumber)) {
				await job.log(
					`[MEGAFON] ПРОПУСК: номер ${result.phoneNumber} внутренний, пропускаем Bitrix`,
				);
			} else {
				// Сначала проверяем условия и создаем сделку (если нужно)
				const dealId = await this.checkAndCreateDealForUnknownPhone(result, job);

				// Затем создаем звонок в Bitrix и привязываем к сделке (если есть)
				await this.bitrixCallHandler.sendCallToBitrix(result.id, job, dealId);
			}

			// ОТКЛЮЧЕНО: Winterra транскрибация
			// Перезагружаем call из БД, чтобы получить обновленный winterraTaskId
			// const call = await this.em.getRepository(CallEntity).findOne({ id: result.id });
			// await this.scheduleTranscriptFetch(call, job);
			await job.log(`[ЗАВЕРШЕНО] ✓ Обработка звонка Megafon завершена`);
			return result;
		} else if (jobData.type === 'asterisk') {
			await job.log(`[ASTERISK] Начало обработки звонка Asterisk`);
			const result = await this.callService.processAsteriskCall(payload);
			await job.log(
				`[ASTERISK] ✓ Звонок обработан: id=${result.id}, phone=${result.phoneNumber}, ext=${result.ext}`,
			);

			// Пропускаем внутренние номера - не отправляем ни в Bitrix, ни как сделки
			if (result.phoneNumber && isInternalPhoneNumber(result.phoneNumber)) {
				await job.log(
					`[ASTERISK] ПРОПУСК: номер ${result.phoneNumber} внутренний, пропускаем Bitrix`,
				);
			} else {
				// Сначала проверяем условия и создаем сделку (если нужно)
				const dealId = await this.checkAndCreateDealForUnknownPhone(result, job);

				// Затем создаем звонок в Bitrix и привязываем к сделке (если есть)
				await this.bitrixCallHandler.sendCallToBitrix(result.id, job, dealId);
			}

			// ОТКЛЮЧЕНО: Winterra транскрибация
			// Перезагружаем call из БД, чтобы получить обновленный winterraTaskId
			// const call = await this.em.getRepository(CallEntity).findOne({ id: result.id });
			// await this.scheduleTranscriptFetch(call, job);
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
	 * Возвращает dealId если сделка создана, иначе null
	 */
	private async checkAndCreateDealForUnknownPhone(
		result: CallEntity,
		job: Job,
	): Promise<string | null> {
		if (!result || !result.phoneNumber) {
			return null;
		}

		await job.log(
			`[DEAL_CHECK] Проверка условий для создания сделки: phone=${result.phoneNumber}`,
		);

		// Проверка 0: У пользователя звонка должна быть роль "менеджер"
		if (!result.user) {
			await job.log(`[DEAL_CHECK] Пропуск: у звонка ${result.id} нет пользователя`);
			return null;
		}

		const hasManagerRole = await this.checkUserHasManagerRole(result.user.id);
		if (!hasManagerRole) {
			await job.log(
				`[DEAL_CHECK] Пропуск: пользователь ${result.user.id} не имеет роль менеджер`,
			);
			return null;
		}

		// Проверка 1: Номер НЕ является внутренним (меньше 11 цифр)
		if (isInternalPhoneNumber(result.phoneNumber)) {
			await job.log(
				`[DEAL_CHECK] Пропуск: номер ${result.phoneNumber} внутренний (меньше 11 цифр)`,
			);
			return null;
		}

		// Проверка 2: Номер НЕ является одним из наших
		if (isExcludedPhoneNumber(result.phoneNumber)) {
			await job.log(`[DEAL_CHECK] Пропуск: номер ${result.phoneNumber} в списке исключений`);
			return null;
		}

		// Проверка 3: Номер НЕ связан с ContactPerson
		const contactPhone = await this.em.getRepository(ContactPhoneEntity).findOne({
			phoneNumber: result.phoneNumber,
		});

		if (contactPhone) {
			await job.log(
				`[DEAL_CHECK] Пропуск: номер ${result.phoneNumber} связан с ContactPerson`,
			);
			return null;
		}

		// Проверка 4: Номер НЕ связан с Account
		const account = await this.em.getRepository(AccountEntity).findOne({
			phone: result.phoneNumber,
		});

		if (account) {
			await job.log(`[DEAL_CHECK] Пропуск: номер ${result.phoneNumber} связан с Account`);
			return null;
		}

		// Проверка 5: Номер НЕ связан с User.phoneWork
		const user = await this.em.getRepository(UserEntity).findOne({
			phoneWork: result.phoneNumber,
		});

		if (user) {
			await job.log(
				`[DEAL_CHECK] Пропуск: номер ${result.phoneNumber} связан с User.phoneWork`,
			);
			return null;
		}

		// Все условия совпали - создаем сделку сразу (без очереди)
		await job.log(`[DEAL_CHECK] ✓ Все условия выполнены, создаем сделку напрямую`);

		const dealId = await this.bitrixCallHandler.createDealIfNeeded(result.id, job);
		return dealId;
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
