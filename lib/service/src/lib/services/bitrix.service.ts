import {Injectable, Logger} from "@nestjs/common";
import {HttpService} from "@nestjs/axios";
import {firstValueFrom} from "rxjs";

@Injectable()
export class BitrixService {
  private logger = new Logger(BitrixService.name)
  private readonly url = 'https://etc.bitrix24.ru/rest/17/9qmus889jaxbq7xd/'

  constructor(private httpService: HttpService) {
  }

  async contactCreate(fields: any) {
    const url = this.url + 'crm.contact.add';
    return (await firstValueFrom(this.httpService.post(url, {...fields}))).data
  }

  async contactFind(fields: any) {
    const url = this.url + 'crm.contact.list';
    return (await firstValueFrom(this.httpService.post(url, {...fields}))).data
  }

  async createLead(fields: any) {
    const url = this.url + 'crm.lead.add';
    this.logger.debug(url)
    return (await firstValueFrom(this.httpService.post(url, {...fields}))).data
  }

  async createDeal(fields: any) {
    const url = this.url + 'crm.deal.add';
    this.logger.debug(url)
    return (await firstValueFrom(this.httpService.post(url, {...fields}))).data
  }

}
