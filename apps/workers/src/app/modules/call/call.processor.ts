import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { BULL_QUEUES, BITRIX_JOBS } from '@ets/config';
import { Logger } from '@nestjs/common';
import { CreateRequestContext, EntityManager } from '@mikro-orm/postgresql';
import { CallEntity, LEAD_STATUS, LeadEntity, LeadService, CallService } from '@ets/service';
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
	) {
		super();
	}

	@CreateRequestContext()
	async process(job: Job): Promise<any> {
		const jobData = job.data;
		const eventDto = jobData.eventDto;
		const payload = jobData.payload || eventDto.payload;

		this.logger.debug('=== CallProcessor: job data ===', jobData);

		if (jobData.type === 'mango-event') {
			//return this.mangoEventProcess(job);
		} else if (jobData.type === 'megafon') {
			this.logger.debug('=== CallProcessor: calling processMegafonCall ===');
			const result = await this.callService.processMegafonCall(payload);
			this.logger.debug('=== CallProcessor: processMegafonCall completed ===');
			return result;
		} else if (jobData.type === 'asterisk') {
			this.logger.debug('=== CallProcessor: calling processAsteriskCall ===');
			const result = await this.callService.processAsteriskCall(payload);
			this.logger.debug('=== CallProcessor: processAsteriskCall completed ===');

			// Если звонок на ext 705 (заказ обратного звонка), отправляем в Bitrix
			if (result && Number(result.ext) === 705 && result.phoneNumber) {
				this.logger.log(
					`Call to ext 705 detected, sending to Bitrix: ${result.phoneNumber}`,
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
}
