import { Injectable, Logger } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { RealizationService, PeriodService, RoleEntity } from '@ets/service';
import { UserTgEntity } from '@ets/service';
import { UserEntity } from '@ets/service';
import { GroupBy } from '@ets/types/ts';
import { Cron } from '@nestjs/schedule';
import { CreateRequestContext } from '@mikro-orm/core';
import { UserRoleEntity } from '@ets/service';
import { TelegramService } from './telegram.service';
import { UserRepository } from '@ets/service';

interface ManagerRecipient {
	user: UserEntity;
	telegramChatId: number;
	timezoneOffsetHours: number; // смещение от Москвы в часах
}

@Injectable()
export class SalesNotifierService {
	private readonly logger = new Logger(SalesNotifierService.name);
	private readonly targetHour = 13;
	private readonly targetMinute = 40;
	private alreadySentKeys = new Set<string>();

	constructor(
		private readonly em: EntityManager,
		private readonly telegramService: TelegramService,
		private readonly realizationService: RealizationService,
		private readonly periodService: PeriodService,
		private readonly userRepo: UserRepository,
	) {}

	@Cron('* * * * *')
	@CreateRequestContext()
	async tick(): Promise<void> {
		try {
			const nowMoscow = new Date();
			this.logger.debug(`Cron tick at Moscow time: ${nowMoscow.toISOString()}`);

			// Очищаем старые ключи в начале каждого тика
			this.cleanupSentKeys();

			const recipients = await this.getManagerRecipients();
			const ropRecipients = await this.getRopRecipients();
			this.logger.log(
				`Recipients count: ${recipients.length}, ROP recipients: ${ropRecipients.length}`,
			);
			if (recipients.length === 0 && ropRecipients.length === 0) {
				this.logger.log('No recipients to notify at this tick');
				return;
			}

			let sentCount = 0;

			// Обрабатываем менеджеров
			for (const recipient of recipients) {
				if (await this.shouldSendNow(recipient, 'manager')) {
					try {
						await this.sendDailySales(recipient);
						sentCount++;
					} catch (error) {
						this.logger.error(
							`Failed to send daily sales to manager ${recipient.user.id}:`,
							error,
						);
					}
				}
			}

			// Обрабатываем РОПов
			for (const recipient of ropRecipients) {
				if (await this.shouldSendNow(recipient, 'rop')) {
					try {
						// Получаем подчиненных один раз
						const subordinates = await this.userRepo.findSubordinatesByHeadUserId(
							recipient.user.id,
						);
						await this.sendRopQuarterSales(recipient, subordinates);
						sentCount++;
					} catch (error) {
						this.logger.error(
							`Failed to send ROP sales to user ${recipient.user.id}:`,
							error,
						);
					}
				}
			}

			if (sentCount > 0) {
				this.logger.log(`Successfully sent ${sentCount} notifications`);
			}
		} catch (error) {
			this.logger.error('Cron tick failed:', error);
		}
	}

	private async shouldSendNow(
		recipient: ManagerRecipient,
		type: 'manager' | 'rop',
	): Promise<boolean> {
		const nowMoscow = new Date();
		const localNow = this.addHours(nowMoscow, recipient.timezoneOffsetHours);

		// Проверяем рабочий день
		if (!this.isWorkingDayLocal(localNow)) {
			return false;
		}

		// Проверяем время
		if (
			localNow.getHours() !== this.targetHour ||
			localNow.getMinutes() !== this.targetMinute
		) {
			return false;
		}

		// Проверяем, не отправляли ли уже сегодня
		const key = `${type[0]}:${recipient.user.id}:${this.formatDateKey(localNow)}`;
		if (this.alreadySentKeys.has(key)) {
			this.logger.debug(`Notification already sent today for ${type} ${recipient.user.id}`);
			return false;
		}

		this.alreadySentKeys.add(key);
		return true;
	}

	private cleanupSentKeys(): void {
		// Простая очистка: если ключ относится не к сегодняшней дате (по Москве), удаляем
		const todayKey = this.formatDateKey(new Date());
		for (const key of Array.from(this.alreadySentKeys)) {
			if (!key.endsWith(`:${todayKey}`)) this.alreadySentKeys.delete(key);
		}
	}

	private addHours(date: Date, hours: number): Date {
		const d = new Date(date.getTime());
		d.setHours(d.getHours() + hours);
		return d;
	}

	private isWorkingDayLocal(localDate: Date): boolean {
		// Проверяем через PeriodService.getWorkDays для одного дня
		const start = new Date(
			localDate.getFullYear(),
			localDate.getMonth(),
			localDate.getDate(),
			0,
			0,
			0,
			0,
		);
		const end = new Date(
			localDate.getFullYear(),
			localDate.getMonth(),
			localDate.getDate(),
			23,
			59,
			59,
			999,
		);
		return this.periodService.getWorkDays(start, end).length > 0;
	}

	private formatDateKey(date: Date): string {
		const y = date.getFullYear();
		const m = (date.getMonth() + 1).toString().padStart(2, '0');
		const d = date.getDate().toString().padStart(2, '0');
		return `${y}-${m}-${d}`;
	}

	private async getManagerRecipients(): Promise<ManagerRecipient[]> {
		const managerUserRoles = await this.em.find(
			UserRoleEntity,
			{ role: { name: 'manager' } },
			{ populate: ['user', 'user.department'] },
		);

		const managerUserIds = managerUserRoles.map(ur => ur.user.id);
		this.logger.log(`Managers found: ${managerUserIds.length}`);
		if (managerUserIds.length === 0) return [];

		const tgLinks = await this.em.find(
			UserTgEntity,
			{ user: { id: { $in: managerUserIds } }, tgid: { $ne: null } } as any,
			{ populate: ['user', 'user.department'] },
		);
		this.logger.log(`Manager tg links: ${tgLinks.length}`);

		const recipients: ManagerRecipient[] = [];
		for (const link of tgLinks) {
			const chatIdRaw = link.tgid;
			if (!chatIdRaw) continue;
			const chatId = Number(chatIdRaw);
			if (!Number.isFinite(chatId)) continue;

			const user = link.user;
			if (!user) continue;
			const tz = user.department?.timezone ?? 0;
			recipients.push({ user, telegramChatId: chatId, timezoneOffsetHours: tz });
		}
		return recipients;
	}

	private async getRopRecipients(): Promise<ManagerRecipient[]> {
		try {
			const roleRop = await this.em
				.getRepository(RoleEntity)
				.findOne({ name: 'rop', module: 5 });
			const ropUsers = await this.userRepo.filter({ roleIds: [roleRop.id] });

			this.logger.log(`ROP users found: ${ropUsers.length}`);

			if (ropUsers.length === 0) {
				return [];
			}

			const ropUserIds = ropUsers.map(user => user.id);
			const tgLinks = await this.em.find(
				UserTgEntity,
				{ user: { id: { $in: ropUserIds } }, tgid: { $ne: null } },
				{ populate: ['user', 'user.department'] },
			);

			this.logger.log(`ROP telegram links found: ${tgLinks.length}`);

			const recipients: ManagerRecipient[] = [];
			let withSubordinatesCount = 0;

			for (const link of tgLinks) {
				if (!link.tgid || !link.user) continue;

				const chatId = Number(link.tgid);
				if (!Number.isFinite(chatId)) {
					this.logger.warn(
						`Invalid telegram chat ID: ${link.tgid} for ROP user ${link.user.id}`,
					);
					continue;
				}

				try {
					// Проверяем, есть ли у РОПа подчиненные
					const subordinates = await this.userRepo.findSubordinatesByHeadUserId(
						link.user.id,
					);

					if (subordinates.length > 0) {
						withSubordinatesCount++;
						const tz = link.user.department?.timezone ?? 0;
						recipients.push({
							user: link.user,
							telegramChatId: chatId,
							timezoneOffsetHours: tz,
						});
						this.logger.log(
							`ROP ${link.user.id} has ${subordinates.length} subordinates`,
						);
					} else {
						this.logger.log(`ROP ${link.user.id} has no subordinates, skipping`);
					}
				} catch (error) {
					this.logger.error(
						`Error checking subordinates for ROP ${link.user.id}:`,
						error,
					);
					continue;
				}
			}

			this.logger.log(`ROP recipients with subordinates: ${withSubordinatesCount}`);
			return recipients;
		} catch (error) {
			this.logger.error('Error getting ROP recipients:', error);
			return [];
		}
	}

	private formatCurrencyRub(amount: number): string {
		return new Intl.NumberFormat('ru-RU').format(Math.round(amount)) + ' ₽';
	}

	private toLabel(date: Date): string {
		const dd = date.getDate().toString().padStart(2, '0');
		const mm = (date.getMonth() + 1).toString().padStart(2, '0');
		return `${dd}.${mm}`;
	}

	private buildQuickChartUrl(labels: string[], data: number[]): string {
		const chartConfig = {
			type: 'bar',
			data: {
				labels,
				datasets: [
					{
						label: 'Продажи',
						data,
						backgroundColor: 'rgba(54, 162, 235, 0.6)',
						borderColor: 'rgba(54, 162, 235, 1)',
						borderWidth: 1,
					},
				],
			},
			options: {
				plugins: {
					legend: { display: false },
				},
				scales: {
					y: { beginAtZero: true },
				},
			},
		};

		return `https://quickchart.io/chart?c=${encodeURIComponent(JSON.stringify(chartConfig))}&format=png&width=900&height=400&backgroundColor=white`;
	}

	private getLocalDayRangeInMoscowTZ(nowMoscow: Date, tzOffsetHours: number): [Date, Date] {
		const localNow = this.addHours(nowMoscow, tzOffsetHours);
		const localStart = new Date(
			localNow.getFullYear(),
			localNow.getMonth(),
			localNow.getDate(),
			0,
			0,
			0,
			0,
		);
		const localEnd = new Date(
			localNow.getFullYear(),
			localNow.getMonth(),
			localNow.getDate(),
			23,
			59,
			59,
			999,
		);
		// Переводим локальные моменты обратно в московское время
		const startInMoscow = this.addHours(localStart, -tzOffsetHours);
		const endInMoscow = this.addHours(localEnd, -tzOffsetHours);
		return [startInMoscow, endInMoscow];
	}

	private async sendDailySales(recipient: ManagerRecipient): Promise<void> {
		// 1) Период последних 30 рабочих дней (по календарю компании)
		const end = new Date();
		const start = new Date();
		start.setDate(end.getDate() - 60); // с запасом назад, чтобы набрать 30 рабочих дней
		start.setHours(0, 0, 0, 0);
		end.setHours(23, 59, 59, 999);

		const workDays = this.periodService.getWorkDays(start, end);
		const last30WorkDays = workDays.slice(-30);
		if (last30WorkDays.length === 0) return;

		const resByDay = await this.realizationService.summary({
			period: [last30WorkDays[0], last30WorkDays[last30WorkDays.length - 1]],
			onlyWorkDays: true,
			authorIds: [recipient.user.id],
			groupBy: [GroupBy.DAY],
		});

		const mapDayToSum = new Map<string, number>();
		for (const row of resByDay) {
			const dayKey = String(row.day).slice(0, 10);
			mapDayToSum.set(dayKey, Number(row.sum) || 0);
		}

		const labels: string[] = [];
		const data: number[] = [];
		for (const d of last30WorkDays) {
			const key = this.formatDateKey(d);
			labels.push(this.toLabel(d));
			data.push(mapDayToSum.get(key) ?? 0);
		}

		const chartUrl = this.buildQuickChartUrl(labels, data);

		// 3) Сумма за сегодня
		const nowMoscow = new Date();
		const [todayStartMoscow, todayEndMoscow] = this.getLocalDayRangeInMoscowTZ(
			nowMoscow,
			recipient.timezoneOffsetHours,
		);
		const todayRes = await this.realizationService.summary({
			period: [todayStartMoscow, todayEndMoscow],
			authorIds: [recipient.user.id],
		});
		const todaySum = todayRes?.[0]?.sum ? Number(todayRes[0].sum) : 0;
		const caption = `Сумма продаж за сегодня - ${this.formatCurrencyRub(todaySum)}`;

		await this.telegramService.bot.telegram.sendPhoto(recipient.telegramChatId, chartUrl, {
			caption,
		});
	}

	private async sendRopQuarterSales(
		recipient: ManagerRecipient,
		subordinates: UserEntity[],
	): Promise<void> {
		// Используем переданных подчинённых
		if (subordinates.length === 0) return;
		const authorIds = subordinates.map(u => u.id);

		// Последние 3 календарных месяца (рабочие дни)
		const end = new Date();
		const start = new Date();
		start.setMonth(start.getMonth() - 3);
		start.setHours(0, 0, 0, 0);
		end.setHours(23, 59, 59, 999);

		const workDays = this.periodService.getWorkDays(start, end);
		if (workDays.length === 0) return;

		const resByDay = await this.realizationService.summary({
			period: [workDays[0], workDays[workDays.length - 1]],
			onlyWorkDays: true,
			authorIds,
			groupBy: [GroupBy.DAY],
		});

		const mapDayToSum = new Map<string, number>();
		for (const row of resByDay) {
			const dayKey = String(row.day).slice(0, 10);
			mapDayToSum.set(dayKey, (mapDayToSum.get(dayKey) ?? 0) + (Number(row.sum) || 0));
		}

		const labels: string[] = [];
		const data: number[] = [];
		for (const d of workDays) {
			const key = this.formatDateKey(d);
			labels.push(this.toLabel(d));
			data.push(mapDayToSum.get(key) ?? 0);
		}

		const totalSum = data.reduce((acc, v) => acc + v, 0);
		const chartUrl = this.buildQuickChartUrl(labels, data);
		const caption = `Продажи подчинённых за 3 месяца — ${this.formatCurrencyRub(totalSum)}`;

		await this.telegramService.bot.telegram.sendPhoto(recipient.telegramChatId, chartUrl, {
			caption,
		});
	}
}
