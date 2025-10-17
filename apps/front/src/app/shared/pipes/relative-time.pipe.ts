import { Pipe, PipeTransform, ChangeDetectorRef, OnDestroy, NgZone } from '@angular/core';

/**
 * Pipe для отображения даты в относительном формате с автоматическим обновлением
 *
 * @example
 * {{ date | relativeTime }}
 *
 * Форматы вывода:
 * - 0-59 секунд: "53 сек. назад" (обновляется каждые 10 секунд)
 * - 1-59 минут: "5 мин. назад" (обновляется каждую минуту)
 * - Сегодня: "сегодня в 10:29"
 * - Вчера: "вчера в 10:29"
 * - Старше: "18 окт 2025 18:23"
 */
@Pipe({
	name: 'relativeTime',
	standalone: true,
	pure: false, // Нужен для динамического обновления
})
export class RelativeTimePipe implements PipeTransform, OnDestroy {
	private timer: number | null = null;
	private lastValue: string | null = null;
	private lastDate: Date | null = null;

	constructor(
		private changeDetectorRef: ChangeDetectorRef,
		private ngZone: NgZone,
	) {}

	transform(value: string | Date | null | undefined): string {
		if (!value) {
			return '';
		}

		const date = typeof value === 'string' ? new Date(value) : value;

		if (isNaN(date.getTime())) {
			return '';
		}

		// Если дата изменилась, пересоздаем таймер
		if (!this.lastDate || this.lastDate.getTime() !== date.getTime()) {
			this.lastDate = date;
			this.removeTimer();
			this.createTimer(date);
		}

		this.lastValue = this.formatRelativeTime(date);
		return this.lastValue;
	}

	ngOnDestroy(): void {
		this.removeTimer();
	}

	private formatRelativeTime(date: Date): string {
		const now = new Date();
		const diffMs = now.getTime() - date.getTime();
		const diffSeconds = Math.floor(diffMs / 1000);
		const diffMinutes = Math.floor(diffSeconds / 60);
		//const diffHours = Math.floor(diffMinutes / 60);
		//const diffDays = Math.floor(diffHours / 24);

		// 0-59 секунд
		if (diffSeconds < 60) {
			return `${diffSeconds} сек. назад`;
		}

		// 1-59 минут
		if (diffMinutes < 60) {
			return `${diffMinutes} мин. назад`;
		}

		// Сегодня
		if (this.isToday(date, now)) {
			return `сегодня в ${this.formatTime(date)}`;
		}

		// Вчера
		if (this.isYesterday(date, now)) {
			return `вчера в ${this.formatTime(date)}`;
		}

		// Старше
		return this.formatFullDate(date);
	}

	private isToday(date: Date, now: Date): boolean {
		return (
			date.getDate() === now.getDate() &&
			date.getMonth() === now.getMonth() &&
			date.getFullYear() === now.getFullYear()
		);
	}

	private isYesterday(date: Date, now: Date): boolean {
		const yesterday = new Date(now);
		yesterday.setDate(yesterday.getDate() - 1);

		return (
			date.getDate() === yesterday.getDate() &&
			date.getMonth() === yesterday.getMonth() &&
			date.getFullYear() === yesterday.getFullYear()
		);
	}

	private formatTime(date: Date): string {
		const hours = date.getHours().toString().padStart(2, '0');
		const minutes = date.getMinutes().toString().padStart(2, '0');
		return `${hours}:${minutes}`;
	}

	private formatFullDate(date: Date): string {
		const day = date.getDate();
		const monthNames = [
			'янв',
			'фев',
			'мар',
			'апр',
			'май',
			'июн',
			'июл',
			'авг',
			'сен',
			'окт',
			'ноя',
			'дек',
		];
		const month = monthNames[date.getMonth()];
		const year = date.getFullYear();
		const hours = date.getHours().toString().padStart(2, '0');
		const minutes = date.getMinutes().toString().padStart(2, '0');
		return `${day} ${month} ${year} в ${hours}:${minutes}`;
	}

	private createTimer(date: Date): void {
		const now = new Date();
		const diffMs = now.getTime() - date.getTime();
		const diffSeconds = Math.floor(diffMs / 1000);
		const diffMinutes = Math.floor(diffSeconds / 60);

		// Для секунд - обновляем каждые 10 секунд
		if (diffSeconds < 60) {
			this.ngZone.runOutsideAngular(() => {
				this.timer = window.setInterval(() => {
					this.ngZone.run(() => {
						this.changeDetectorRef.markForCheck();
					});
				}, 10000);
			});
		}
		// Для минут - обновляем каждую минуту
		else if (diffMinutes < 60) {
			this.ngZone.runOutsideAngular(() => {
				this.timer = window.setInterval(() => {
					this.ngZone.run(() => {
						this.changeDetectorRef.markForCheck();
					});
				}, 60000);
			});
		}
		// Для остальных случаев таймер не нужен
	}

	private removeTimer(): void {
		if (this.timer !== null) {
			clearInterval(this.timer);
			this.timer = null;
		}
	}
}
