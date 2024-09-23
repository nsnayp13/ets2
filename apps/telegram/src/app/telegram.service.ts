import {Injectable} from '@nestjs/common';
import {Service} from "@ets/service";
import {Telegraf} from "telegraf";

@Injectable()
export class TelegramService {


  public adminId = 836258689;


  // async sendMessageToChannel(text:string) {
  //   await this.bot.telegram.sendMessage(`@${this.channelUsername}`, text);
  // }

  public readonly bot: Telegraf

  constructor(private service: Service, private readonly _bot: Telegraf) {
    this.bot = _bot;
  }


  getData(): { message: string } {
    return this.service.getData();
  }
}
