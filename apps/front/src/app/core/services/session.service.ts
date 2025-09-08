import { Injectable, signal } from '@angular/core';
import { SimpleEncryptionService } from '../../shared/services/simple-encryption.service';
import { LoggedIn } from '../../shared/interfaces/client-localstorage';
import { LoggerService } from '../services/logger.service';
import { AuthSessionService } from './auth-session.service';

interface SessionData {
	token: string;
	user: LoggedIn;
}

@Injectable({
	providedIn: 'root',
})
export class SessionService {
	private sessionSignal = signal<SessionData | null>(null);
	getSession = () => this.sessionSignal();

	constructor(
		private crypto: SimpleEncryptionService,
		private authSessionService: AuthSessionService,
		private logger: LoggerService,
	) {}

	findSidByUserId(userId: string): string | null {
		for (let i = 0; i < localStorage.length; i++) {
			const key = localStorage.key(i);
			if (!key?.startsWith('session_')) continue;

			const raw = localStorage.getItem(key);
			if (!raw) continue;

			try {
				const session = JSON.parse(raw);

				if (String(session.user?.id) === userId) {
					return key.replace('session_', '');
				}
			} catch (err) {
				this.logger.warn('Ошибка чтения сессии:', err);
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
			this.logger.warn('Сессия с таким пользователем не найдена.');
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

	getToken(): string | null {
		return this.sessionSignal()?.token ?? null;
	}

	getUser(): LoggedIn | null {
		return this.sessionSignal()?.user ?? null;
	}

	logout(): void {
		const sid = this.getSessionIdFromHash();
		if (sid) localStorage.removeItem(`session_${sid}`);

		// Удалить только sid из hash из url
		if (window.location.hash.includes('sid=')) {
			const newHash = window.location.hash
				.replace(/sid=[^&]+&?/, '') // удаляет sid=... и возможный &
				.replace(/^#&/, '#') // если остался & в начале
				.replace(/&$/, ''); // если & в конце
			window.location.hash = newHash === '#' ? '' : newHash;
		}

		// Очистка всех сессий
		// this.authSessionService.clearAllSessions();

		this.sessionSignal.set(null);
	}

	isLoggedIn(): boolean {
		return !!this.getSession();
	}
}
