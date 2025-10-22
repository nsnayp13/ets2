import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { BULL_QUEUES } from '@ets/config';
import { Logger } from '@nestjs/common';
import { CreateRequestContext, EntityManager } from '@mikro-orm/postgresql';
import { CallEntity, LEAD_STATUS, LeadEntity, LeadService, CallService } from '@ets/service';

@Processor(BULL_QUEUES.CALLS)
export class CallProcessor extends WorkerHost {
	private logger = new Logger(CallProcessor.name);

	constructor(
		private em: EntityManager,
		private leadService: LeadService,
		private callService: CallService,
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
