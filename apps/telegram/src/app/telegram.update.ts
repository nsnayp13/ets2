import { Injectable } from '@nestjs/common';
import { Command, Ctx, On, Start, Update } from 'nestjs-telegraf';
import { Scenes } from 'telegraf';
import { TelegramService } from './telegram.service';
import { CreateRequestContext } from '@mikro-orm/core';
import { EntityManager } from '@mikro-orm/postgresql';
import { HttpService } from '@nestjs/axios';
import {
	UserService,
	RoleEntity,
	UserTgEntity,
	PeriodService,
	Period,
	ClientResponsibleMonthHistoryService,
	PlanReportService,
	RealizationService,
	DepartmentService,
} from '@ets/service';

export type TelegrafContext = Scenes.SceneContext;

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
};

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
		private periodService: PeriodService,
	) {}

	private async getUserRolesFlags(userId: number): Promise<{ isAdmin: boolean; isRop: boolean }> {
		const roles = await this.em.getRepository(RoleEntity).find({
			module: { id: 5 },
			roleUsers: { user: userId },
		});

		const normalize = (v?: string | null) => (v ?? '').trim().toLowerCase();
		const isMatch = (role: RoleEntity, variants: string[]) => {
			const name = normalize(role.name);
			const title = normalize(role.title ?? undefined);
			return variants.some(v => name === v || title === v);
		};

		const adminVariants = ['admin', 'админ', 'administrator', 'администратор'];
		const ropVariants = ['rop', 'роп'];

		const isAdmin = roles.some(r => isMatch(r, adminVariants));
		const isRop = roles.some(r => isMatch(r, ropVariants));

		return { isAdmin, isRop };
	}

	private async getAccessibleDepartmentIds(userId: number): Promise<number[]> {
		// Таблица прав доступа к подразделениям: membership.user_access_department_site
		// Ожидаемые столбцы: user_id, department_id
		const sql = `select department_id from membership.user_access_department_site where user_id = ?`;
		const rows = (await this.em.getConnection().execute(sql, [userId])) as Array<{
			department_id: number;
		}>;
		return rows.map(r => Number(r.department_id)).filter(id => Number.isFinite(id));
	}

	calculateSalesForecast(currentDate: Date, currentSales, targetSales) {
		// Получаем рабочие дни месяца через periodService
		const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
		const endOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
		const workDays = this.periodService.getWorkDays(startOfMonth, endOfMonth);
		const today = currentDate.getDate();
		const passedWorkDays = workDays.filter(d => d.getDate() <= today).length;
		const totalWorkDays = workDays.length;
		const remainingWorkDays = totalWorkDays - passedWorkDays;

		const avgSalesPerDay = currentSales / (passedWorkDays || 1);
		const forecastSales = avgSalesPerDay * remainingWorkDays;
		const totalForecast = currentSales + forecastSales;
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
			completionPercentage: completionPercentage,
		};
	}

	@Command('sales')
	@CreateRequestContext()
	async salesCommand(@Ctx() ctx: TelegrafContext) {
		const telegramId = ctx.chat.id;
		const tgUser = await this.em
			.getRepository(UserTgEntity)
			.findOne({ tgid: telegramId.toString() }, { populate: ['user'] });

		if (tgUser && tgUser.user.active === true) {
			const { isAdmin, isRop } = await this.getUserRolesFlags(tgUser.user.id);
			if (!isAdmin && !isRop) {
				await ctx.reply(`Доступ ограничен`);
				return;
			}
			await ctx.reply(`Выберите период`, {
				reply_markup: {
					inline_keyboard: [
						[
							{ text: 'Сегодня', callback_data: 'sales:today' },
							{ text: 'Вчера', callback_data: 'sales:yesterday' },
							{
								text: new Date().toLocaleString('ru', { month: 'long' }),
								callback_data: 'sales:this_month',
							},
							{
								text: new Date().getFullYear().toString(),
								callback_data: 'sales:this_year',
							},
						],
					],
				},
			});
		} else {
			await ctx.reply(`Доступ ограничен`);
		}
	}

	@Command('plan')
	@CreateRequestContext()
	async planCommand(@Ctx() ctx: TelegrafContext) {
		const telegramId = ctx.chat.id;

		const tgUser = await this.em
			.getRepository(UserTgEntity)
			.findOne({ tgid: telegramId.toString() }, { populate: ['user'] });

		if (tgUser && tgUser.user.active === true && [37, 5, 30].includes(tgUser.user.id)) {
			const startDate = new Date();
			startDate.setDate(1);
			startDate.setHours(0, 0, 0, 0);
			const fdm = startDate;

			const reportUsers = (
				await this.clientResponsibleMonthHistoryService.report(fdm)
			).filter(r => r.plan > 0);
			const users = await this.userService.findAll();

			const planReport = await this.planReportService.planYearDepartmentReport();
			const planCompanyReport = await this.planReportService.planYearCompanyReport();

			const userData = reportUsers.map(r => {
				const percentCompleted = Math.round((r.realizationClientsNowSum / r.plan) * 100);

				const stat = this.calculateSalesForecast(
					new Date(),
					r.realizationClientsNowSum,
					r.plan,
				);
				console.log(stat);

				const forecastPercent = stat.completionPercentage;

				const data = { ...r, ...{ percentCompleted, forecastPercent } };
				return data;
			});

			userData.sort((a, b) => (a.forecastPercent < b.forecastPercent ? 1 : -1));

			const smile = (num: number) => {
				if (num >= 95) {
					return `🟢`;
				} else if (num >= 90 && num < 95) {
					return '🟠';
				} else {
					return '🔴';
				}
				// 🟢🔵🟠
			};

			const msg = `<u>ВЫПОЛНЕНИЕ ПЛАНА НА ${new Date().getFullYear()} ГОД</u>\nПервая цифра - факт, вторая - прогноз.\n\n${smile(planCompanyReport.forecastPercent)} По компании факт ${planCompanyReport.percentCompleted}%, прогноз ${planCompanyReport.forecastPercent}%
\n${planReport.map(r => `${smile(r.forecastPercent)} ${r.percentCompleted}%, ${r.forecastPercent}% - ${r.title}`).join('\n')}
      \n<u>ВЫПОЛНЕНИЕ ПЛАНА ${new Date().toLocaleString('ru', { month: 'long' }).toUpperCase()}</u>\nПервая цифра - факт, вторая - прогноз.\n\n${userData.map(r => `${smile(r.forecastPercent)} ${r.percentCompleted}%, ${r.forecastPercent}%  - ${users.find(d => d.id === r.userId)?.lastName}`).join('\n')}`;

			await ctx.reply(msg, { parse_mode: 'HTML' });
		} else {
			await ctx.reply(`Доступ ограничен`);
		}
	}

	@On('callback_query')
	@CreateRequestContext()
	async onCallbackQuery(ctx: TelegrafContext) {
		const messageId = (ctx.update as any).callback_query.message.message_id;
		const telegramId = +ctx.chat.id;
		const data = (ctx.update as any).callback_query.data;

		const keys = data.split(':');
		if (keys[0] === 'sales') {
			const periodKey = keys[1];

			if (!keys[2]) {
				await this.telegramService.bot.telegram.editMessageText(
					telegramId,
					messageId,
					undefined,
					`Выберите разрез`,
					{
						reply_markup: {
							inline_keyboard: [
								[
									{
										text: 'По подразделениям',
										callback_data: `sales:${periodKey}:departmentId`,
									},
									{
										text: 'По авторам реализаций',
										callback_data: `sales:${periodKey}:authorId`,
									},
								],
							],
						},
					},
				);
			} else {
				const groupBy = keys[2];
				await this.sales(periodKey, messageId, telegramId, groupBy);
			}
		}
	}

	day(date) {
		return new Date(date).toLocaleDateString();
	}

	async sales(
		periodType: string,
		messageId: number,
		telegramId: number,
		groupBy: 'departmentId' | 'authorId',
	) {
		let period: [Date, Date];
		if (periodType === 'today') {
			period = this.periodService.toDate(Period.TODAY);
		} else if (periodType === 'yesterday') {
			period = this.periodService.toDate(Period.YESTERDAY);
		} else if (periodType === 'this_month') {
			period = this.periodService.toDate(Period.THIS_MONTH);
		} else if (periodType === 'this_year') {
			period = this.periodService.toDate(Period.THIS_YEAR);
		} else {
			period = [new Date(), new Date()];
		}

		// Определяем роль пользователя и допустимые подразделения (для РОП)
		const tgUser = await this.em
			.getRepository(UserTgEntity)
			.findOne({ tgid: telegramId.toString() }, { populate: ['user'] });

		let departmentIdsFilter: number[] | undefined = undefined;

		if (tgUser && tgUser.user) {
			const { isAdmin, isRop } = await this.getUserRolesFlags(tgUser.user.id);
			if (!isAdmin && isRop) {
				const ids = await this.getAccessibleDepartmentIds(tgUser.user.id);
				if (!ids.length) {
					await this.telegramService.bot.telegram.editMessageText(
						telegramId,
						messageId,
						undefined,
						`Нет доступных подразделений для отчета`,
					);
					return;
				}
				departmentIdsFilter = ids;
			}
		}

		const res: any[] = await this.realService.summary({
			period,
			groupBy: [groupBy as any],
			departmentIds: departmentIdsFilter,
		});

		res.sort((a, b) => (a.sum < b.sum ? 1 : -1));

		const res2: any[] = await this.realService.summary({
			period,
			departmentIds: departmentIdsFilter,
		});

		const departments = await this.departmentService.findAll();
		const users = await this.userService.findAll();

		let title = '';
		if (periodType === 'today' || periodType === 'yesterday') {
			title = `<b>Отчет по реализациям ${this.day(period[0])}</b>`;
		} else {
			title = `<b>Отчет по реализациям ${this.day(period[0])} - ${this.day(period[1])}</b>`;
		}

		if (groupBy === 'departmentId') {
			await this.telegramService.bot.telegram.editMessageText(
				telegramId,
				messageId,
				undefined,
				`${title}\n\n<u>Сумма по подразделениям</u>\nСумма: ${numberFormat(res2[0].sum)} ₽. Наценка: ${res2[0].margin}%\n
${res.map(r => `<u>${departments.find(d => d.id === r.departmentId)?.title}</u>\nСумма: ${numberFormat(r.sum)} ₽. Наценка: ${r.margin}%`).join('\n\n')}
      `,
				{ parse_mode: 'HTML' },
			);
		} else if (groupBy === 'authorId') {
			await this.telegramService.bot.telegram.editMessageText(
				telegramId,
				messageId,
				undefined,
				`${title}\n\n<u>Сумма по подразделениям</u>\nСумма: ${numberFormat(res2[0].sum)} ₽. Наценка: ${res2[0].margin}%\n
${res.map(r => `<u>${users.find(d => d.id === r.authorId)?.lastName} ${users.find(d => d.id === r.authorId)?.name}</u>\nСумма: ${numberFormat(r.sum)} ₽. Наценка: ${r.margin}%`).join('\n\n')}
      `,
				{ parse_mode: 'HTML' },
			);
		}
	}

	async sendCommands(telegramId: number) {
		await this.telegramService.bot.telegram.setMyCommands(
			[
				{ command: '/sales', description: 'Отчет по реализациям' },
				{ command: '/plan', description: 'Отчет по планам' },
				{ command: '/whoami', description: 'Показать chat_id' },
			],
			{ scope: { chat_id: telegramId, type: 'chat' } },
		);
	}

	@Command('whoami')
	async whoami(@Ctx() ctx: TelegrafContext) {
		await ctx.reply(`chat_id: ${ctx.chat.id}`);
	}

	@Start()
	@CreateRequestContext()
	async handleStart(@Ctx() ctx: TelegrafContext) {
		const telegramId = ctx.chat.id;
		const token = (ctx as any)?.payload;

		if (token) {
			const tgUser = await this.em.getRepository(UserTgEntity).findOne({ token });

			if (!tgUser) {
				ctx.reply('Токен неверный');
				return;
			}

			if (tgUser.tgid) {
				ctx.reply('Токен уже авторизован у другого аккаунта');
				return;
			}

			await this.sendCommands(telegramId);

			tgUser.tgid = telegramId.toString();
			await this.em.persistAndFlush(tgUser);

			return;
		} else {
			const tgUser = await this.em
				.getRepository(UserTgEntity)
				.findOne({ tgid: telegramId.toString() }, { populate: ['user'] });
			if (!tgUser) {
				ctx.reply('Необходимо авторизоваться');
				return;
			}
			ctx.reply('Обновляем команды');
			await this.sendCommands(telegramId);
		}

		//ctx.reply(JSON.stringify(this.telegramService.getData()))
	}
}
