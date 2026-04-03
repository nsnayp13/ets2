import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { Cron } from '@nestjs/schedule';
import { CreateRequestContext } from '@mikro-orm/core';
import { EntityManager } from '@mikro-orm/postgresql';
import {
	CallEntity,
	CallRepository,
	PeriodService,
	UserEntity,
	UserRepository,
	UserTgEntity,
} from '@ets/service';
import { BULL_JOBS_TELEGRAM, BULL_QUEUES } from '@ets/config';

interface HeadRecipient {
	user: UserEntity;
	timezoneOffsetHours: number;
}

interface CallAgg {
	count: number;
	durationSec: number;
}

@Injectable()
export class SubordinateCallsReportService {
	private readonly logger = new Logger(SubordinateCallsReportService.name);
	/** Локальный час филиала руководителя (0–23), в течение которого отправляем отчёт; cron — раз в час */
	private readonly targetHour = 18;
	private readonly sentKeys = new Set<string>();

	constructor(
		private readonly em: EntityManager,
		private readonly callRepo: CallRepository,
		private readonly periodService: PeriodService,
		private readonly userRepo: UserRepository,
		@InjectQueue(BULL_QUEUES.TELEGRAM)
		private readonly telegramQueue: Queue,
	) {}

	@Cron('0 * * * *')
	@CreateRequestContext()
	async tick(): Promise<void> {
		try {
			this.cleanupSentKeys();
			const recipients = await this.getHeadRecipients();
			if (recipients.length === 0) {
				return;
			}
			const nowMoscow = new Date();
			let queued = 0;
			for (const recipient of recipients) {
				if (!this.isTimeToSend(recipient, nowMoscow)) {
					continue;
				}
				const localKey = this.sentKey(recipient, nowMoscow);
				if (this.sentKeys.has(localKey)) {
					continue;
				}
				try {
					const content = await this.buildReportMessage(recipient, nowMoscow);
					await this.telegramQueue.add(
						BULL_JOBS_TELEGRAM.USER_NOTIFICATION,
						{ userId: recipient.user.id, content },
						{ removeOnComplete: 100, removeOnFail: 50 },
					);
					this.sentKeys.add(localKey);
					queued++;
				} catch (error) {
					this.logger.error(
						`Subordinate calls report failed for head ${recipient.user.id}:`,
						error,
					);
				}
			}
			if (queued > 0) {
				this.logger.log(`Queued ${queued} subordinate calls report(s) for Telegram`);
			}
		} catch (error) {
			this.logger.error('SubordinateCallsReportService tick failed:', error);
		}
	}

	private async getHeadRecipients(): Promise<HeadRecipient[]> {
		// Руководители подразделений: см. UserRepository.filter isHead → departmentsHead (mngr.department.head_user_id)
		const departmentHeads = await this.userRepo.filter({ active: true, isHead: true });
		const headUserIds = departmentHeads.map(u => u.id);
		if (headUserIds.length === 0) {
			return [];
		}

		const tgLinks = await this.em.find(
			UserTgEntity,
			{
				user: { id: { $in: headUserIds }, active: true },
				tgid: { $ne: null },
			},
			{ populate: ['user', 'user.department'] },
		);

		const out: HeadRecipient[] = [];
		for (const link of tgLinks) {
			if (!link.tgid || !link.user) {
				continue;
			}
			const tgidTrimmed = String(link.tgid).trim();
			if (!tgidTrimmed) {
				continue;
			}
			if (!Number.isFinite(Number(tgidTrimmed))) {
				this.logger.warn(
					`Invalid telegram chat ID: ${link.tgid} for department head user ${link.user.id}`,
				);
				continue;
			}

			try {
				const subordinates = await this.userRepo.findSubordinatesByHeadUserId(link.user.id);
				if (subordinates.length === 0) {
					continue;
				}
				const tz = link.user.department?.timezone ?? 0;
				out.push({ user: link.user, timezoneOffsetHours: tz });
			} catch (error) {
				this.logger.error(
					`Error checking subordinates for department head ${link.user.id}:`,
					error,
				);
			}
		}
		return out;
	}

	private isTimeToSend(recipient: HeadRecipient, nowMoscow: Date): boolean {
		const localNow = this.addHours(nowMoscow, recipient.timezoneOffsetHours);
		if (!this.isWorkingDayLocal(localNow)) {
			return false;
		}
		if (localNow.getHours() !== this.targetHour) {
			return false;
		}
		return true;
	}

	private sentKey(recipient: HeadRecipient, nowMoscow: Date): string {
		const localNow = this.addHours(nowMoscow, recipient.timezoneOffsetHours);
		return `sc:${recipient.user.id}:${this.formatDateKey(localNow)}`;
	}

	private cleanupSentKeys(): void {
		const todayKey = this.formatDateKey(new Date());
		for (const key of Array.from(this.sentKeys)) {
			if (!key.endsWith(`:${todayKey}`)) {
				this.sentKeys.delete(key);
			}
		}
	}

	private addHours(date: Date, hours: number): Date {
		const d = new Date(date.getTime());
		d.setHours(d.getHours() + hours);
		return d;
	}

	private isWorkingDayLocal(localDate: Date): boolean {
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

	private getLocalDayRangeInMoscowTZ(
		nowMoscow: Date,
		tzOffsetHours: number,
	): [Date, Date] {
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
		const startInMoscow = this.addHours(localStart, -tzOffsetHours);
		const endInMoscow = this.addHours(localEnd, -tzOffsetHours);
		return [startInMoscow, endInMoscow];
	}

	private async buildReportMessage(
		recipient: HeadRecipient,
		nowMoscow: Date,
	): Promise<string> {
		const subordinates = await this.userRepo.findSubordinatesByHeadUserId(recipient.user.id);
		const userIds = subordinates.map(u => u.id);
		const period = this.getLocalDayRangeInMoscowTZ(
			nowMoscow,
			recipient.timezoneOffsetHours,
		);
		const baseFilter = {
			userIds,
			period,
			populateUser: true as const,
		};

		const [withClient, withoutClient] = await Promise.all([
			this.callRepo.filter({ ...baseFilter, clientRequired: true }),
			this.callRepo.filter({ ...baseFilter, clientIdNull: true }),
		]);

		const aggWith = this.aggregateByUserId(withClient);
		const aggWithout = this.aggregateByUserId(withoutClient);

		const localNow = this.addHours(nowMoscow, recipient.timezoneOffsetHours);
		const dateLabel = `${localNow.getDate().toString().padStart(2, '0')}.${(localNow.getMonth() + 1).toString().padStart(2, '0')}.${localNow.getFullYear()}`;

		const sortedSubs = [...subordinates].sort((a, b) =>
			this.userDisplayName(a).localeCompare(this.userDisplayName(b), 'ru'),
		);

		const lines: string[] = [
			`<b>Звонки подчинённых за ${this.escapeHtml(dateLabel)}</b>`,
			'',
		];

		for (const sub of sortedSubs) {
			const w = aggWith.get(sub.id) ?? { count: 0, durationSec: 0 };
			const wo = aggWithout.get(sub.id) ?? { count: 0, durationSec: 0 };
			const name = this.escapeHtml(this.userDisplayName(sub));
			lines.push(`<b>${name}</b>`);
			lines.push(
				`По клиентской базе: ${w.count} зв., ${this.formatDuration(w.durationSec)}`,
			);
			lines.push(
				`Не по клиентской базе: ${wo.count} зв., ${this.formatDuration(wo.durationSec)}`,
			);
			lines.push('');
		}

		return lines.join('\n').trimEnd();
	}

	private aggregateByUserId(calls: CallEntity[]): Map<number, CallAgg> {
		const m = new Map<number, CallAgg>();
		for (const c of calls) {
			const uid = c.user?.id;
			if (uid == null) {
				continue;
			}
			const cur = m.get(uid) ?? { count: 0, durationSec: 0 };
			cur.count += 1;
			cur.durationSec += c.duration ?? 0;
			m.set(uid, cur);
		}
		return m;
	}

	private userDisplayName(u: UserEntity): string {
		const parts = [u.lastName, u.name, u.secondName].filter(
			(x): x is string => !!x && String(x).trim() !== '',
		);
		return parts.length > 0 ? parts.join(' ') : `ID ${u.id}`;
	}

	private formatDuration(seconds: number): string {
		const s = Math.max(0, Math.round(seconds));
		const m = Math.floor(s / 60);
		const r = s % 60;
		if (m === 0) {
			return `${r} с`;
		}
		return `${m} мин ${r} с`;
	}

	private escapeHtml(text: string): string {
		return text
			.replace(/&/g, '&amp;')
			.replace(/</g, '&lt;')
			.replace(/>/g, '&gt;');
	}
}
