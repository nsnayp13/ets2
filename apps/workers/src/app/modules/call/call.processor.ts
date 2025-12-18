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
		this.logger.debug('=== CallProcessor: job data ===', { name: job.name, data: job.data });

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

			// Если звонок на ext 755 (заказ обратного звонка), отправляем в Bitrix
			if (result && Number(result.ext) === 755 && result.phoneNumber) {
				// Проверяем, что номер не внутренний (меньше 11 цифр)
				if (isInternalPhoneNumber(result.phoneNumber)) {
					this.logger.log(
						`Call to ext 755 with internal phone number (${result.phoneNumber}), skipping Bitrix`,
					);
				} else if (!result.user) {
					this.logger.log(`Call to ext 755 has no user assigned, skipping Bitrix`);
				} else {
					// Проверяем роль менеджер
					const hasManagerRole = await this.checkUserHasManagerRole(result.user.id);
					if (!hasManagerRole) {
						this.logger.log(
							`User ${result.user.id} does not have manager role, skipping Bitrix for ext 755 call`,
						);
					} else {
						this.logger.log(
							`Call to ext 755 detected, sending to Bitrix: ${result.phoneNumber}`,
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
				}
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
	 * Проверяет условия и создает сделку для неизвестного номера
	 */
	private async checkAndCreateDealForUnknownPhone(result: CallEntity): Promise<void> {
		if (!result || !result.phoneNumber) {
			return;
		}

		// Проверка 0: У пользователя звонка должна быть роль "менеджер"
		if (!result.user) {
			this.logger.log(`Call ${result.id} has no user assigned, skipping deal creation`);
			return;
		}

		const hasManagerRole = await this.checkUserHasManagerRole(result.user.id);
		if (!hasManagerRole) {
			this.logger.log(
				`User ${result.user.id} does not have manager role, skipping deal creation for call ${result.id}`,
			);
			return;
		}

		// Проверка 1: Номер НЕ является внутренним (меньше 11 цифр)
		if (isInternalPhoneNumber(result.phoneNumber)) {
			this.logger.log(
				`Phone ${result.phoneNumber} is internal (less than 11 digits), skipping deal creation`,
			);
			return;
		}

		// Проверка 2: Номер НЕ является одним из наших
		if (isExcludedPhoneNumber(result.phoneNumber)) {
			this.logger.log(
				`Phone ${result.phoneNumber} is in excluded list, skipping deal creation`,
			);
			return;
		}

		// Проверка 3: Номер НЕ связан с ContactPerson
		const contactPhone = await this.em.getRepository(ContactPhoneEntity).findOne({
			phoneNumber: result.phoneNumber,
		});

		if (contactPhone) {
			this.logger.log(
				`Phone ${result.phoneNumber} is linked to ContactPerson, skipping deal creation`,
			);
			return;
		}

		// Проверка 4: Номер НЕ связан с Account
		const account = await this.em.getRepository(AccountEntity).findOne({
			phone: result.phoneNumber,
		});

		if (account) {
			this.logger.log(
				`Phone ${result.phoneNumber} is linked to Account, skipping deal creation`,
			);
			return;
		}

		// Проверка 5: Номер НЕ связан с User.phoneWork
		const user = await this.em.getRepository(UserEntity).findOne({
			phoneWork: result.phoneNumber,
		});

		if (user) {
			this.logger.log(
				`Phone ${result.phoneNumber} is linked to User.phoneWork, skipping deal creation`,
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
			this.logger.log(
				`Задача на получение транскрибации поставлена в очередь WINTERRA для звонка ${call.id}, taskId: ${call.winterraTaskId}`,
			);
		} catch (error) {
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
