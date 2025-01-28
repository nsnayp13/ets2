import {Processor, WorkerHost} from "@nestjs/bullmq";
import {Job} from "bullmq";
import {BULL_QUEUES} from "@ets/config";
import {Logger} from "@nestjs/common";
import {CreateRequestContext, EntityManager} from "@mikro-orm/postgresql";
import {CallEntity} from "../../../back/src/app/service/entity/call.entity";


@Processor(BULL_QUEUES.CALL)
export class CallProcessor extends WorkerHost {

  private logger = new Logger(CallProcessor.name)

  constructor(private em: EntityManager) {
    super();

  }

  @CreateRequestContext()
  async process(job: Job, token: string | undefined): Promise<any> {
    if (job.name === "mango-event") {
      return this.mangoEventProcess(job)
    }
  }


  async mangoEventProcess(job: Job) {
    const {callerNumber, utmSource, utmMedium} = job.data;
    let {dateStart} = job.data;
    dateStart = new Date(dateStart);
    dateStart.setHours(dateStart.getHours() - 4);
    const call = await this.em.getRepository(CallEntity).findOne({
      phoneNumber: callerNumber,
      dateCreate: {$gte: dateStart},
    });
    if (call) {
      call.utm = `${utmSource}|${utmMedium}`;
      await this.em.persistAndFlush(call)
    }


    return call?.id

  }


}
