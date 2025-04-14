import {Injectable} from '@nestjs/common';
import {Command, Ctx, On, Start, Update} from 'nestjs-telegraf';

import {Scenes} from 'telegraf';
import {TelegramService} from "./telegram.service";
import {UserService} from "../../../back/src/app/service/user/user.service";
import {CreateRequestContext} from "@mikro-orm/core";
import {EntityManager} from "@mikro-orm/postgresql";
import {RealizationService} from 'apps/back/src/app/service/realization/realization.service';
import {DepartmentService} from "../../../back/src/app/service/department/department.service";
import {UserTgEntity} from "../../../back/src/app/service/user/user-tg.entity";


// eslint-disable-next-line @typescript-eslint/no-empty-interface
export interface TelegrafContext extends Scenes.SceneContext {
}

const numberFormat = (number: any, separator = ' ', decimals = 0, dec_point = ' '): any => {
  number = (number + '').replace(/[^0-9+\-Ee.]/g, '');
  const n: number = !isFinite(+number) ? 0 : +number;
  const prec: number = !isFinite(+decimals) ? 0 : Math.abs(decimals);
  const sep: string = separator ?? ',';
  const dec: string = dec_point ?? '.';

  const toFixedFix = (num: number, precision: number): string => {
    const k = Math.pow(10, precision);
    return (Math.round(num * k) / k).toFixed(precision);
  };

  // Фиксим баг в IE parseFloat(0.55).toFixed(0) = 0;
  const s: string[] = (prec ? toFixedFix(n, prec) : Math.round(n).toString()).split('.');

  if (s[0].length > 3) {
    s[0] = s[0].replace(/\B(?=(?:\d{3})+(?!\d))/g, sep);
  }

  if (prec > 0) {
    s[1] = (s[1] || '').padEnd(prec, '0');
  }

  return s.join(dec);
}

const months = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь']

@Update()
@Injectable({})
export class TelegramUpdate {

  constructor(
    private em: EntityManager,
    private telegramService: TelegramService,
    private userService: UserService,
    private realService: RealizationService,
    private departmentService: DepartmentService
  ) {
  }

  @Command('sales')
  @CreateRequestContext()
  async salesCommand(@Ctx() ctx: TelegrafContext) {
    const telegramId = ctx.chat.id;
    const tgUser = await this.em.getRepository(UserTgEntity).findOne({tgid: telegramId.toString()}, {populate: ['user']});

    if (tgUser && tgUser.user.active === true) {

      await ctx.reply(`Выберите период`, {
        reply_markup:
          {
            inline_keyboard: [
              [
                {text: 'Сегодня', callback_data: 'sales_today'},
                {text: 'Вчера', callback_data: 'sales_yesterday'},
                {text: months[new Date().getMonth()], callback_data: 'sales_this_month'},
                {text: new Date().getFullYear().toString(), callback_data: 'sales_this_year'},
              ],
            ],
          }
      })
    } else {
      await ctx.reply(`Доступ ограничен`)
    }
  }


  @On('callback_query')
  @CreateRequestContext()
  async onCallbackQuery(ctx: TelegrafContext) {


    const messageId = (ctx.update as any).callback_query.message.message_id;
    const telegramId = +ctx.chat.id;
    const data = (ctx.update as any).callback_query.data

    if (data === 'sales_today') {
      await this.sales('today', messageId, telegramId);
    } else if (data === 'sales_this_month') {
      await this.sales('this_month', messageId, telegramId);
    } else if (data === 'sales_this_year') {
      await this.sales('this_year', messageId, telegramId);
    } else if (data === 'sales_yesterday') {
      await this.sales('yesterday', messageId, telegramId);
    }


  }

  day(date) {
    return new Date(date).toISOString().split('T')[0];
  }

  utc(date: Date) {
    return new Date(Date.UTC(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      date.getHours(), date.getMinutes(), date.getSeconds(), date.getMilliseconds()
    ));
  }


  async sales(periodType: string, messageId: number, telegramId: number) {

    let period: [Date, Date] = [new Date(), new Date()]
    if (periodType === 'today') {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(0, 0, 0, 0);

      const today = (new Date());
      today.setHours(0, 0, 0, 0);

      period = [this.utc(today), this.utc(tomorrow)];
    } else if (periodType === 'yesterday') {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      yesterday.setHours(0, 0, 0, 0);

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      period = [this.utc(yesterday), this.utc(today)];
    } else if (periodType === 'this_month') {
      const startDate = new Date();
      startDate.setDate(1);
      startDate.setHours(0, 0, 0, 0);
      period = [this.utc(startDate), this.utc(new Date())];
    } else if (periodType === 'this_year') {
      const startDate = new Date();
      startDate.setMonth(0, 1);
      startDate.setHours(0, 0, 0, 0);

      period = [this.utc(startDate), this.utc(new Date())];
    }

    const res: any[] = await this.realService.summary({
      period,
      groupBy: ['departmentId']
    })

    res.sort((a, b) => a.sum < b.sum ? 1 : -1);

    const res2: any[] = await this.realService.summary({
      period,
    })

    const departments: any[] = await this.departmentService.findAll()

    let title = ''
    if (periodType === 'today' || periodType === 'yesterday') {
      title = `<b>Отчет по реализациям ${this.day(period[0])}</b>`
    } else {
      title = `<b>Отчет по реализациям ${this.day(period[0])} - ${this.day(period[1])}</b>`
    }

    await this.telegramService.bot.telegram.editMessageText(telegramId, messageId, undefined, `${title}\n\n<u>Компания</u>\nСумма: ${numberFormat(res2[0].sum)} ₽. Наценка: ${res2[0].margin}%\n
${res.map(r => `<u>${departments.find(d => d.id === r.departmentId)?.title}</u>\nСумма: ${numberFormat(r.sum)} ₽. Наценка: ${r.margin}%`).join('\n\n')}
      `, {parse_mode: 'HTML'});
  }


  @Start()
  @CreateRequestContext()
  async handleStart(@Ctx() ctx: TelegrafContext) {

    const telegramId = ctx.chat.id;
    const token = (ctx as any)?.payload;


    if (token) {


      const tgUser = await this.em.getRepository(UserTgEntity).findOne({token});

      if (!tgUser) {
        ctx.reply('Токен неверный')
        return
      }


      if (tgUser.tgid) {
        ctx.reply('Токен уже авторизован у другого аккаунта')
        return
      }

      await this.telegramService.bot.telegram.setMyCommands(
        [
          {command: '/sales', description: 'Отчет по реализациям'},
        ],
        {scope: {chat_id: telegramId, type: 'chat'}})

      tgUser.tgid = telegramId.toString();
      await this.em.persistAndFlush(tgUser);


      return
    }


    //ctx.reply(JSON.stringify(this.telegramService.getData()))

  }
}
