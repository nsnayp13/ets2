import { Inject, Injectable, PLATFORM_ID } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { isPlatformBrowser } from '@angular/common';

@Injectable({
	providedIn: 'root',
})
export class LocalStorageService {
	private readonly storageSub = new BehaviorSubject<string | null>(null);
	public storage$: Observable<string | null> = this.storageSub.asObservable();

	private isBrowser: boolean;

	public constructor(@Inject(PLATFORM_ID) platformId: object) {
		this.isBrowser = isPlatformBrowser(platformId);
	}

	public setItem(key: string, value: unknown): void {
		try {
			if (value !== undefined && value !== null) {
				localStorage.setItem(key, JSON.stringify(value));
				this.storageSub.next('changed');
			}
		} catch (e) {
			console.error('Error saving to localStorage', e);
		}
	}

	public getItem<T>(key: string): T | null {
		const item = this.isBrowser ? localStorage.getItem(key) : null;

		console.log('item', item);

		try {
			return item ? JSON.parse(item) : null;
		} catch (e) {
			console.error('Error getting data from localStorage', e);

			return null;
		}
	}

	public removeItem(key: string): void {
		localStorage.removeItem(key);
		this.storageSub.next('changed');
	}

	public clearAuthData(): void {
		localStorage.removeItem('access_token');
		localStorage.removeItem('refresh_token');
		localStorage.removeItem('user');
	}

	public clear(): void {
		localStorage.clear();
		this.storageSub.next('changed');
	}
}
