import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import {
	BULL_QUEUES,
	WINTERRA_JOBS,
	isExcludedPhoneNumber,
	isInternalPhoneNumber,
	isMegafonFunnel9Line,
	BITRIX_DEAL_SOURCE_FUNNEL14_LINK,
	COMPANY_FORM_BASE_URL,
	BitrixDealCategory,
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
				// Линия Авито (79250287580) → воронка 9 (Авито), остальные звонки Мегафон → воронка 14
				const funnelId = isMegafonFunnel9Line(result.phoneEts)
					? BitrixDealCategory.MAIN_SALES
					: 14;
				if (funnelId === BitrixDealCategory.MAIN_SALES) {
					await job.log(
						`[MEGAFON] Линия Авито ${result.phoneEts} → создание сделки в воронке 9 (Авито)`,
					);
				}
				// Сначала проверяем условия и создаем сделку (если нужно)
				const dealId = await this.checkAndCreateDealForUnknownPhone(result, job, {
					funnelId,
				});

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
	 * @param options.funnelId - ID воронки Bitrix (по умолчанию 14); для линии Авито (79250287580) передаётся 9 (воронка Авито)
	 */
	private async checkAndCreateDealForUnknownPhone(
		result: CallEntity,
		job: Job,
		options?: { funnelId?: number },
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

		// Проверка 3: Номер НЕ связан с User.phoneWork
		const user = await this.em.getRepository(UserEntity).findOne({
			phoneWork: result.phoneNumber,
		});

		if (user) {
			await job.log(
				`[DEAL_CHECK] Пропуск: номер ${result.phoneNumber} связан с User.phoneWork`,
			);
			return null;
		}

		// Решение о создании сделки в воронке 14:
		// Создаём если: (1) номер ни с кем не связан, (2) связан с account без client,
		// (3) связан с account или contact, у которого client с responsible.isFake или status.id не в (1,9)
		const decision = await this.getFunnel14CreateDealDecision(result.phoneNumber, job);
		if (!decision.shouldCreate) {
			await job.log(
				`[DEAL_CHECK] Пропуск: номер ${result.phoneNumber} не подходит под условия воронки 14`,
			);
			return null;
		}

		// Все условия совпали - создаем сделку сразу (без очереди)
		const funnelId = options?.funnelId ?? 14;
		await job.log(
			`[DEAL_CHECK] ✓ Условия выполнены, создаем сделку в воронке ${funnelId}`,
		);

		const dealId = await this.bitrixCallHandler.createDealIfNeeded(
			result.id,
			job,
			decision.sourceFields,
			funnelId,
		);
		return dealId;
	}

	/**
	 * Решение о создании сделки в воронке 14 по номеру телефона.
	 * Создаём если: номер не связан; или связан с account без client;
	 * или связан с account/contact, у которого client с responsible.isFake или status.id не в (1,9).
	 * При наличии связи заполняем источник 540 и ссылку на форму.
	 */
	private async getFunnel14CreateDealDecision(
		phoneNumber: string,
		job: Job,
	): Promise<{
		shouldCreate: boolean;
		sourceFields?: Record<string, unknown>;
	}> {
		const statusIdsNoDeal = [1, 9]; // при status in (1,9) и не isFake — не создаём
		const excludedCompanyId = 39402; // при companyId === 39402 не создаём сделку

		const account = await this.em.getRepository(AccountEntity).findOne(
			{ phone: phoneNumber },
			{
				populate: [
					'clientAccount',
					'clientAccount.client',
					'clientAccount.client.responsible',
					'clientAccount.client.status',
					'clientAccount.client.company',
				],
			},
		);

		// Связь по account: без client — создаём с customerId; с client — по условию
		if (account) {
			const client = account.client ?? null;
			if (!client) {
				await job.log(
					`[DEAL_CHECK] Номер связан с Account (id=${account.id}) без Client — создаём сделку`,
				);
				return {
					shouldCreate: true,
					sourceFields: {
						UF_CRM_1765188062323: BITRIX_DEAL_SOURCE_FUNNEL14_LINK,
						UF_CRM_1759840409223: `${COMPANY_FORM_BASE_URL}&customerId=${account.id}`,
					},
				};
			}
			const companyIdForExclude = client.company?.id ?? null;
			// Создаём только если: companyId !== 39402 И responsible.isFake И (нет статуса ИЛИ status.id не в (1, 9))
			const qualify =
				companyIdForExclude !== excludedCompanyId &&
				client.responsible?.isFake === true &&
				(!client.status || !statusIdsNoDeal.includes(client.status.id));
			if (qualify) {
				await job.log(
					`[DEAL_CHECK] Номер связан с Account → Client (id=${client.id}), условие выполнено — создаём сделку`,
				);
				return {
					shouldCreate: true,
					sourceFields: {
						UF_CRM_1765188062323: BITRIX_DEAL_SOURCE_FUNNEL14_LINK,
						UF_CRM_1759840409223: companyIdForExclude
							? `${COMPANY_FORM_BASE_URL}&companyId=${companyIdForExclude}`
							: `${COMPANY_FORM_BASE_URL}&customerId=${account.id}`,
					},
				};
			}
			await job.log(
				`[DEAL_CHECK] Номер связан с Account → Client (id=${client.id}), status=${client.status?.id}, isFake=${client.responsible?.isFake}, companyId=${companyIdForExclude} — не создаём`,
			);
			return { shouldCreate: false };
		}

		const contactPhone = await this.em.getRepository(ContactPhoneEntity).findOne(
			{ phoneNumber },
			{
				populate: [
					'contact',
					'contact.clientContact',
					'contact.clientContact.client',
					'contact.clientContact.client.responsible',
					'contact.clientContact.client.status',
					'contact.clientContact.client.company',
				],
			},
		);

		if (contactPhone) {
			const clientContact = contactPhone.contact?.clientContact;
			const client = clientContact?.client ?? null;
			if (!client) {
				await job.log(
					`[DEAL_CHECK] Номер связан с ContactPerson без Client — создаём сделку`,
				);
				return { shouldCreate: true };
			}
			// У client всегда есть company (связь обязательная)
			const companyId = client.company?.id ?? null;
			// Создаём только если: companyId !== 39402 И responsible.isFake И (нет статуса ИЛИ status.id не в (1, 9))
			const qualifyContact =
				companyId !== excludedCompanyId &&
				client.responsible?.isFake === true &&
				(!client.status || !statusIdsNoDeal.includes(client.status.id));
			if (qualifyContact) {
				await job.log(
					`[DEAL_CHECK] Номер связан с ContactPerson → Client (id=${client.id}) — создаём сделку`,
				);
				const linkUrl = companyId
					? `${COMPANY_FORM_BASE_URL}&companyId=${companyId}`
					: `${COMPANY_FORM_BASE_URL}&customerId=`;
				return {
					shouldCreate: true,
					sourceFields: {
						UF_CRM_1765188062323: BITRIX_DEAL_SOURCE_FUNNEL14_LINK,
						UF_CRM_1759840409223: linkUrl,
					},
				};
			}
			await job.log(
				`[DEAL_CHECK] Номер связан с ContactPerson → Client (id=${client.id}), status=${client.status?.id}, companyId=${companyId} — не создаём`,
			);
			return { shouldCreate: false };
		}

		// Номер ни с кем не связан
		await job.log(`[DEAL_CHECK] Номер не связан ни с Account, ни с ContactPerson — создаём сделку`);
		return { shouldCreate: true };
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
