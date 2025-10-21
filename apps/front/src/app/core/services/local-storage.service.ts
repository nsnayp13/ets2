import { Inject, Injectable, PLATFORM_ID } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { isPlatformBrowser } from '@angular/common';
import { LoggerService } from './logger.service';

@Injectable({
	providedIn: 'root',
})
export class LocalStorageService {
	private readonly storageSub = new BehaviorSubject<string | null>(null);
	public storage$: Observable<string | null> = this.storageSub.asObservable();

	private isBrowser: boolean;

	public constructor(
		private logger: LoggerService,
		@Inject(PLATFORM_ID) platformId: object,
	) {
		this.isBrowser = isPlatformBrowser(platformId);
	}

	public setItem(key: string, value: unknown): void {
		if (!this.isBrowser) {
			return;
		}
		try {
			if (value !== undefined && value !== null) {
				localStorage.setItem(key, JSON.stringify(value));
				this.storageSub.next('changed');
			}
		} catch (e) {
			this.logger.error('Error saving to localStorage', e);
		}
	}

	public getItem<T>(key: string): T | null {
		const item = this.isBrowser ? localStorage.getItem(key) : null;

		try {
			return item ? JSON.parse(item) : null;
		} catch (e) {
			this.logger.error('Error getting data from localStorage', e);

			return null;
		}
	}

	public removeItem(key: string): void {
		if (!this.isBrowser) {
			return;
		}
		localStorage.removeItem(key);
		this.storageSub.next('changed');
	}

	public clearAuthData(): void {
		if (!this.isBrowser) {
			return;
		}
		localStorage.removeItem('access_token');
		// refresh_token теперь в cookies, не удаляем из localStorage
		localStorage.removeItem('user');
	}

	public clear(): void {
		if (!this.isBrowser) {
			return;
		}
		localStorage.clear();
		this.storageSub.next('changed');
	}
}
