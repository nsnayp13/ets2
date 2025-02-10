import {Processor, WorkerHost} from "@nestjs/bullmq";
import {Job} from "bullmq";
import {BULL_QUEUES} from "@ets/config";
import {Logger} from "@nestjs/common";
import {CreateRequestContext, EntityManager} from "@mikro-orm/postgresql";
import {CallEntity} from "../../../back/src/app/service/entity/call.entity";
import {LeadEntity} from "../../../back/src/app/service/client/lead/entities/lead.entity";
import {LeadService} from "../../../back/src/app/service/client/lead/lead.service";
import {LEAD_STATUS} from "../../../back/src/app/service/client/lead/entities/lead-status.enum";


@Processor(BULL_QUEUES.CALL)
export class CallProcessor extends WorkerHost {

  private logger = new Logger(CallProcessor.name)

  constructor(private em: EntityManager, private leadService: LeadService) {
    super();

  }

  @CreateRequestContext()
  async process(job: Job, token: string | undefined): Promise<any> {
    if (job.name === "mango-event") {
      return this.mangoEventProcess(job)
    }
  }


  async mangoEventProcess(job: Job) {
    const {callerNumber, utmSource, utmMedium, city} = job.data;
    let {dateStart} = job.data;
    dateStart = new Date(dateStart)
    const dateAfter = new Date(dateStart);
    dateAfter.setHours(dateStart.getHours() - 4);
    const call = await this.em.getRepository(CallEntity).findOne({
      phoneNumber: callerNumber,
      dateCreate: {$gte: dateStart},
    });
    if (call) {

      const utm = `${utmSource}|${utmMedium}`

      call.utm = utm;
      await this.em.persistAndFlush(call);

      // Поиск лида, если нет, то создаем лид
      const existLead = await this.em.getRepository(LeadEntity).findOne({phone: callerNumber});
      if (!existLead) {

        const lead = await this.leadService.create({

          userId: (call?.user?.id ?? 5),
          status: LEAD_STATUS.NEW,
          utm: utm,
          phone: callerNumber,
          region: city,
          description: `Звонок по телефону указанному на сайте`
        });
        return {callId: call?.id, leadId: lead?.id}
      }
      return {callId: call?.id}
    }
    return 'call not found'

  }


}
