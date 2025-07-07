import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { BULL_QUEUES } from '@ets/config';
import { Logger } from '@nestjs/common';
import { CreateRequestContext, EntityManager } from '@mikro-orm/postgresql';
import {
	CallEntity,
	LEAD_STATUS,
	LeadEntity,
	LeadService,
	CallService,
	AccountEntity,
} from '@ets/service';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Processor(BULL_QUEUES.CALL)
export class CallProcessor extends WorkerHost {
	private logger = new Logger(CallProcessor.name);

	constructor(
		private em: EntityManager,
		private leadService: LeadService,
		private callService: CallService,
		@InjectQueue(BULL_QUEUES.BITRIX) private bitrixQ: Queue,
	) {
		super();
	}

	@CreateRequestContext()
	async process(job: Job): Promise<any> {
		// Получаем данные из новой структуры
		const jobData = job.data;
		const eventDto = jobData.eventDto;
		const payload = jobData.payload || eventDto.payload;

		// Определяем тип задачи по имени или содержимому
		if (job.name === 'call') {
			return this.processCallEvent(job);
		} else if (payload.type === 'mango-event') {
			return this.mangoEventProcess(job);
		} else if (payload.type === 'megafon') {
			return this.megafonEventProcess(job);
		} else if (payload.type === 'aster' && payload.dst === '734') {
			await this.bitrixQ.add('yaDirectCall', { phoneNumber: payload.src });
			return false;
		}

		throw new Error(`Неизвестный тип задачи: ${job.name}`);
	}

	async processCallEvent(job: Job) {
		// Обработка стандартного call события
		const { eventDto } = job.data;
		console.log('Processing standard call event:', eventDto);

		// Здесь можно добавить логику обработки стандартного call события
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

			// Поиск лида, если нет, то создаем лид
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
			return { callId: call?.id };
		}
		return 'call not found';
	}

	async megafonEventProcess(job: Job) {
		const payload = job.data.payload;
		const phone = this.callService.formatPhoneNumber(payload.phone);

		// Поиск клиента по номеру телефона
		const companyDepartment = await this.callService['findClientByPhone'](phone);
		const account = await this.em
			.getRepository(AccountEntity)
			.findOne({ phone: parseInt(phone) });

		// Если клиент не найден, отправляем в Bitrix
		if (!companyDepartment && !account) {
			await this.bitrixQ.add('unknownPhone', {
				phoneNumber: phone,
				incoming: payload.type === 'in',
			});
		}

		// Обработка звонка
		return await this.callService.processMegafonCall(payload);
	}
}
