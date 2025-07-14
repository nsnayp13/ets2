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

@Processor(BULL_QUEUES.Calls)
export class CallProcessor extends WorkerHost {
	private logger = new Logger(CallProcessor.name);

	constructor(
		private em: EntityManager,
		private leadService: LeadService,
		private callService: CallService,
		@InjectQueue(BULL_QUEUES.BITRIX) private bitrixQ: Queue,
		@InjectQueue(BULL_QUEUES.TRANSCRIBE) private transcribeQ: Queue, // добавляем очередь транскрибации
	) {
		super();
	}

	@CreateRequestContext()
	async process(job: Job): Promise<any> {
		const jobData = job.data;
		const eventDto = jobData.eventDto;
		const payload = jobData.payload || eventDto.payload;

		//this.logger.log('jobData', jobData);

		if (jobData.type === 'mango-event') {
			return this.mangoEventProcess(job);
		} else if (jobData.type === 'megafon') {
			return this.megafonEventProcess(job);
		} else if (jobData.type === 'aster' && payload.dst === '734') {
			await this.bitrixQ.add('yaDirectCall', { phoneNumber: payload.src });
			return false;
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

	async megafonEventProcess(job: Job) {
		const payload = job.data.payload;
		const phone = this.callService.formatPhoneNumber(payload.phone);

		const companyDepartment = await this.callService['findClientByPhone'](phone);
		const account = await this.em
			.getRepository(AccountEntity)
			.findOne({ phone: parseInt(phone) });

		if (!companyDepartment && !account) {
			await this.bitrixQ.add('unknownPhone', {
				phoneNumber: phone,
				incoming: payload.type === 'in',
			});
		}

		// Обработка звонка через сервис
		const call = await this.callService.processMegafonCall(payload);

		// Если запись скачана и длительность подходит — ставим задачу на транскрибацию
		if (
			call.recordFetched &&
			call.duration &&
			call.duration < 60 * 5 &&
			call.duration > 15 &&
			call.linkRecord
		) {
			await this.transcribeQ.add('transcribe', {
				callId: call.id,
				filePath: call.linkRecord,
			});
		}

		return call;
	}
}
