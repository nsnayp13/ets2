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
import {
  ClientResponsibleMonthHistoryService
} from "../../../back/src/app/service/client/client-responsible-report/client-responsible-month-history.service";
import {PlanReportService} from "../../../back/src/app/service/report/plan-report.service";
import {HttpService} from "@nestjs/axios";
import {firstValueFrom} from "rxjs";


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


const holidays_2025 = [
  1, 2, 3, 4, 5, 6, 7, 8,
  23, 24,
  121, 122, 123, 124, 125,
  148, 149, 150, 151, 152,
  308, 309, 310,
  365, 366, 367, 368, 369
]

const working_weekends_2025 = [
  24,
  151,
  310
]


/**
 * Рассчитывает количество рабочих дней в месяце для указанной даты
 * @param {Date} currentDate - Текущая дата
 * @returns {Object} { passedWorkDays, remainingWorkDays }
 */
const getWorkDaysInfo = (currentDate = new Date()) => {
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const today = currentDate.getDate();

  // Получаем первый и последний день месяца
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const totalDays = lastDay.getDate();

  let passedWorkDays = 0;
  let remainingWorkDays = 0;

  // Проверяем, нужно ли использовать массивы для 2025 года
  const useHolidays = year === 2025;

  for (let day = 1; day <= totalDays; day++) {
    const date = new Date(year, month, day);
    const dayOfWeek = date.getDay();
    const dayOfYear = Math.floor((date.getTime() - new Date(year, 0, 0).getTime()) / (1000 * 60 * 60 * 24));

    // Определяем, является ли день выходным по умолчанию (суббота/воскресенье)
    const isDefaultWeekend = dayOfWeek === 0 || dayOfWeek === 6;

    // Проверяем, является ли день праздником (для 2025 года)
    const isHoliday = useHolidays && holidays_2025.includes(dayOfYear);

    // Проверяем, является ли день перенесенным рабочим выходным (для 2025 года)
    const isWorkingWeekend = useHolidays && working_weekends_2025.includes(dayOfYear);

    // Определяем, рабочий ли это день
    const isWorkDay = (!isDefaultWeekend && !isHoliday) || isWorkingWeekend;

    if (day <= today) {
      passedWorkDays += isWorkDay ? 1 : 0;
    } else {
      remainingWorkDays += isWorkDay ? 1 : 0;
    }
  }

  return {
    passedWorkDays,
    remainingWorkDays,
    totalWorkDays: passedWorkDays + remainingWorkDays
  };
}


@Update()
@Injectable({})
export class TelegramUpdate {

  constructor(
    private em: EntityManager,
    private telegramService: TelegramService,
    private userService: UserService,
    private realService: RealizationService,
    private departmentService: DepartmentService,
    private clientResponsibleMonthHistoryService: ClientResponsibleMonthHistoryService,
    private planReportService: PlanReportService,
    private http: HttpService,
  ) {
  }

  calculateSalesForecast(currentDate: Date, currentSales, targetSales) {
    // Парсим текущую дату


    const days = getWorkDaysInfo(currentDate)


    const passedWorkDays = days.passedWorkDays;
    const totalWorkDays = days.totalWorkDays;
    const remainingWorkDays = days.remainingWorkDays;

    // Средние продажи в день (на основе уже пройденных рабочих дней)
    const avgSalesPerDay = currentSales / passedWorkDays;

    // Прогнозируемые продажи на оставшиеся дни
    const forecastSales = avgSalesPerDay * remainingWorkDays;

    // Общий прогноз (текущие + прогнозируемые)
    const totalForecast = currentSales + forecastSales;

    // Процент выполнения плана
    const completionPercentage = Math.round((totalForecast / targetSales) * 100);

    return {
      currentDate,
      passedWorkDays,
      remainingWorkDays,
      totalWorkDays,
      currentSales,
      avgSalesPerDay,
      forecastSales,
      totalForecast,
      targetSales,
      completionPercentage: completionPercentage
    };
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
                {text: 'Сегодня', callback_data: 'sales:today'},
                {text: 'Вчера', callback_data: 'sales:yesterday'},
                {text: months[new Date().getMonth()], callback_data: 'sales:this_month'},
                {text: new Date().getFullYear().toString(), callback_data: 'sales:this_year'},
              ],
            ],
          }
      })
    } else {
      await ctx.reply(`Доступ ограничен`)
    }
  }

  @Command('plan')
  @CreateRequestContext()
  async planCommand(@Ctx() ctx: TelegrafContext) {
    const telegramId = ctx.chat.id;

    const tgUser = await this.em.getRepository(UserTgEntity).findOne({tgid: telegramId.toString()}, {populate: ['user']});

    if (tgUser && tgUser.user.active === true) {


      const startDate = new Date();
      startDate.setDate(1);
      startDate.setHours(0, 0, 0, 0);
      const fdm = this.utc(startDate)

      const reportUsers = (await this.clientResponsibleMonthHistoryService.report(fdm)).filter(r => r.plan > 0)
      const users = await this.userService.findAll()

      const planReport = await this.planReportService.planYearDepartmentReport()
      const planCompanyReport = await this.planReportService.planYearCompanyReport()


      const userData = reportUsers.map(r => {


        const percentCompleted = Math.round((r.realizationClientsNowSum / r.plan) * 100);

        const stat = this.calculateSalesForecast(new Date(), r.realizationClientsNowSum, r.plan)
        console.log(stat, getWorkDaysInfo())

        const forecastPercent = stat.completionPercentage

        const data = {...r, ...{percentCompleted, forecastPercent}}
        return data
      })

      userData.sort((a, b) => a.forecastPercent < b.forecastPercent ? 1 : -1)


      const smile = (num: number) => {
        if (num >= 95) {
          return `🟢`
        } else if (num >= 90 && num < 95) {
          return '🟠'
        } else {
          return '🔴'
        }
// 🟢🔵🟠
      }


      const msg = `<u>ВЫПОЛНЕНИЕ ПЛАНА НА ${new Date().getFullYear()} ГОД</u>\nПервая цифра - факт, вторая - прогноз.\n\n${smile(planCompanyReport.forecastPercent)} По компании факт ${planCompanyReport.percentCompleted}%, прогноз ${planCompanyReport.forecastPercent}%
\n${planReport.map(r => `${smile(r.forecastPercent)} ${r.percentCompleted}%, ${r.forecastPercent}% - ${r.title}`).join('\n')}
      \n<u>ВЫПОЛНЕНИЕ ПЛАНА ${months[new Date().getMonth()].toUpperCase()}</u>\nПервая цифра - факт, вторая - прогноз.\n\n${userData.map(r => `${smile(r.forecastPercent)} ${r.percentCompleted}%, ${r.forecastPercent}%  - ${users.find(d => d.id === r.userId)?.lastName}`).join('\n')}`

      await ctx.reply(msg, {parse_mode: 'HTML'})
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

    const keys = data.split(':');
    if (keys[0] === 'sales') {
      const periodKey = keys[1];

      if (!keys[2]) {
        await this.telegramService.bot.telegram.editMessageText(telegramId, messageId, undefined, `Выберите разрез`, {
          reply_markup:
            {
              inline_keyboard: [
                [
                  {text: 'По подразделениям', callback_data: `sales:${periodKey}:departmentId`},
                  {text: 'По авторам реализаций', callback_data: `sales:${periodKey}:authorId`},
                ],
              ],
            }
        })
      } else {

        const groupBy = keys[2]
        await this.sales(periodKey, messageId, telegramId, groupBy);

      }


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


  async sales(periodType: string, messageId: number, telegramId: number, groupBy: 'departmentId' | 'authorId') {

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
      groupBy: [groupBy as any]
    })

    res.sort((a, b) => a.sum < b.sum ? 1 : -1);

    const res2: any[] = await this.realService.summary({
      period,
    })

    const departments = await this.departmentService.findAll()
    const users = await this.userService.findAll()

    let title = ''
    if (periodType === 'today' || periodType === 'yesterday') {
      title = `<b>Отчет по реализациям ${this.day(period[0])}</b>`
    } else {
      title = `<b>Отчет по реализациям ${this.day(period[0])} - ${this.day(period[1])}</b>`
    }

    if (groupBy === 'departmentId') {
      await this.telegramService.bot.telegram.editMessageText(telegramId, messageId, undefined, `${title}\n\n<u>Компания</u>\nСумма: ${numberFormat(res2[0].sum)} ₽. Наценка: ${res2[0].margin}%\n
${res.map(r => `<u>${departments.find(d => d.id === r.departmentId)?.title}</u>\nСумма: ${numberFormat(r.sum)} ₽. Наценка: ${r.margin}%`).join('\n\n')}
      `, {parse_mode: 'HTML'});
    } else if (groupBy === 'authorId') {
      await this.telegramService.bot.telegram.editMessageText(telegramId, messageId, undefined, `${title}\n\n<u>Компания</u>\nСумма: ${numberFormat(res2[0].sum)} ₽. Наценка: ${res2[0].margin}%\n
${res.map(r => `<u>${users.find(d => d.id === r.authorId)?.lastName} ${users.find(d => d.id === r.authorId)?.name}</u>\nСумма: ${numberFormat(r.sum)} ₽. Наценка: ${r.margin}%`).join('\n\n')}
      `, {parse_mode: 'HTML'});
    }


  }


  async sendCommands(telegramId: number) {
    await this.telegramService.bot.telegram.setMyCommands(
      [
        {command: '/sales', description: 'Отчет по реализациям'},
        {command: '/plan', description: 'Отчет по планам'},
      ],
      {scope: {chat_id: telegramId, type: 'chat'}})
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

      await this.sendCommands(telegramId)

      tgUser.tgid = telegramId.toString();
      await this.em.persistAndFlush(tgUser);


      return
    } else {
      const tgUser = await this.em.getRepository(UserTgEntity).findOne({tgid: telegramId.toString()}, {populate: ['user']});
      if (!tgUser) {
        ctx.reply('Необходимо авторизоваться')
        return
      }
      ctx.reply('Обновляем команды')
      await this.sendCommands(telegramId)
    }


    //ctx.reply(JSON.stringify(this.telegramService.getData()))

  }
}
