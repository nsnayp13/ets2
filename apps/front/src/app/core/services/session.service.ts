import { Injectable, signal } from '@angular/core';
import { SimpleEncryptionService } from '../../shared/services/simple-encryption.service';

@Injectable({
	providedIn: 'root',
})
export class SessionService {
	private sessionSignal = signal<any>(null);

	constructor(private crypto: SimpleEncryptionService) {}

	createSessionSh(user: any): string {
		console.log('user createSession', user);

		const rawId = Date.now().toString();
		const encryptedId = this.crypto.encrypt(rawId);
		localStorage.setItem('session_' + encryptedId, JSON.stringify(user));
		return encryptedId;
	}

	getSessionSh(encryptedId: string): any | null {
		const data = localStorage.getItem('session_' + encryptedId);
		return data ? JSON.parse(data) : null;
	}

	deleteSessionSh(encryptedId: string): void {
		localStorage.removeItem('session_' + encryptedId);
	}

	findSidByUserId(userId: string): string | null {
		for (let i = 0; i < localStorage.length; i++) {
			const key = localStorage.key(i);
			if (!key?.startsWith('session_')) continue;

			console.log('key', key);

			const raw = localStorage.getItem(key);
			console.log('raw', raw);

			if (!raw) continue;

			try {
				const session = JSON.parse(raw);

				console.log('session.user session.user?.id', typeof session.user?.id);
				console.log('session.user userId ', typeof userId);
				console.log('session.user id', session);

				if (String(session.user?.id) === userId) {
					return key.replace('session_', '');
				}
			} catch (err) {
				console.warn('Ошибка чтения сессии:', err);
			}
		}

		return null; // Не нашли
	}

	switchToSessionByUserId(userId: string): void {
		const sid = this.findSidByUserId(userId);
		if (sid) {
			location.hash = `sid=${sid}`;
			location.reload(); // или sessionService.loadSessionFromHash()
		} else {
			console.warn('Сессия с таким пользователем не найдена.');
		}
	}

	// Old
	loadSessionFromHash(): void {
		const sid = this.getSessionIdFromHash();
		if (!sid) return;

		const raw = localStorage.getItem(`session_${sid}`);
		this.sessionSignal.set(raw ? JSON.parse(raw) : null);

		// Подгружаем актуальные данные пользователя
	}

	private getSessionIdFromHash(): string | null {
		if (typeof window !== 'undefined' && window.location && window.location.hash) {
			const matches = window.location.hash.match(/sid=([^&]+)/);
			return matches?.[1] ?? null;
		}
		return null;
	}

	// private getSessionIdFromLocalStorage(): string | null {}

	getSession = () => this.sessionSignal();

	getToken(): string | null {
		return this.sessionSignal()?.token ?? null;
	}

	getUser(): any {
		return this.sessionSignal()?.user ?? null;
	}

	logout(): void {
		const sid = this.getSessionIdFromHash();
		if (sid) localStorage.removeItem(`session_${sid}`);
		this.sessionSignal.set(null);
	}
}
