import {Injectable} from '@nestjs/common';
import {Ctx, Start, Update} from 'nestjs-telegraf';

import {Scenes} from 'telegraf';
import {TelegramService} from "./telegram.service";


// eslint-disable-next-line @typescript-eslint/no-empty-interface
export interface TelegrafContext extends Scenes.SceneContext {
}


@Update()
@Injectable({})
export class TelegramUpdate {

  constructor(
    private telegramService: TelegramService,
  ) {
  }


  @Start()
  // @CreateRequestContext()
  async handleStart(@Ctx() ctx: TelegrafContext) {
    ctx.reply(JSON.stringify(this.telegramService.getData()))

  }
}
