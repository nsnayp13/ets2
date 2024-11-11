import {Processor, WorkerHost} from "@nestjs/bullmq";
import {Job} from "bullmq";
import {Logger} from "@nestjs/common";
import {BULL_QUEUES} from "@ets/config";
import {BitrixService} from "@ets/service";


@Processor(BULL_QUEUES.BITRIX)
export class BitrixProcessor extends WorkerHost {
  private logger = new Logger(BitrixProcessor.name)

  constructor(private bitrixService: BitrixService) {
    super();
  }

  async process(job: Job, token: string | undefined): Promise<any> {

    this.logger.debug('start bx')
    if (job.name === 'yaDirectCall' || job.name === 'requestCallback') {


      const title = job.name === 'yaDirectCall' ? 'Звонок Яндекс.Директ' : 'Запрос обратного звонка с сайта'

      const res = await this.bitrixService.createLead({
        "fields": {
          "TITLE": title,
          "OPENED": "Y",
          "PHONE": [
            {
              "VALUE": job.data.phoneNumber,
              "VALUE_TYPE": "WORK"
            }
          ],

        }
      })

      // const res1 = await this.bitrixService.createDeal({
      //   "fields": {
      //     "TITLE": "Звонок Яндекс.Директ",
      //
      //     "STATUS_ID": "C1:NEW",
      //     "CATEGORY_ID": 1,
      //     "OPENED": "Y",
      //     "LEAD_ID": res.result,
      //
      //     "PHONE": [
      //       {
      //         "VALUE": job.data.phoneNumber,
      //         "VALUE_TYPE": "WORK"
      //       }
      //     ],
      //
      //   }
      // })

      // const leadId = res.result;


      //this.logger.debug(JSON.stringify(res))
      return res;

    }

    return;
  }


}
