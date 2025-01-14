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

    const formatPhoneNumber = (str: string) => {
      return str.charAt(0) === '8' ? '7' + str.slice(1) : str;
    }


    this.logger.debug('start bx')
    if (job.name === 'yaDirectCall' || job.name === 'requestCallback' || job.name === 'unknownPhone') {
      let contactId = null;
      const phoneNumber = formatPhoneNumber(job.data.phoneNumber.toString());
      const contacts = (await this.bitrixService.contactFind({
        "filter": {
          "PHONE": phoneNumber
        }, "select": ["ID"]
      })).result;
      if (contacts.length > 0) {
        contactId = contacts[0].ID
      } else {
        contactId = (await this.bitrixService.contactCreate({
          "fields": {
            "PHONE": [
              {
                "VALUE": phoneNumber,
                "VALUE_TYPE": "WORK"
              }
            ],

          }
        })).result
      }


      let title = ''
      if (job.name === 'yaDirectCall') {
        title = 'Звонок Яндекс.Директ'
      } else if (job.name === 'requestCallback') {
        title = 'Запрос обратного звонка с сайта'
      } else if (job.name === 'unknownPhone') {
        title = `Звонок (${job.data.incoming === true ? `входящий` : `исходящий`}) без контакта в админке`
      }


      if (contacts.length > 0 && job.name === 'unknownPhone') {
        return 'Already exist'
      } else {
        const res1 = await this.bitrixService.createDeal({
          "fields": {
            "TITLE": title,
            "STATUS_ID": "C1:NEW",
            "CATEGORY_ID": 1,
            "OPENED": "Y",
            "CONTACT_ID": contactId,
          }
        })

        return res1;
      }


    }

    return;
  }


}
