import { Injectable, signal, inject } from '@angular/core';
import { LoggedIn } from '../../shared/interfaces/client-localstorage';
import { LoggerService } from '../services/logger.service';

interface SessionData {
	token: string;
	user: LoggedIn;
	basketActiveId?: number;
	basketSum?: number;
	// можно добавлять другие поля сессионных данных по мере необходимости
}

@Injectable({
	providedIn: 'root',
})
export class SessionService {
	public sessionSignal = signal<SessionData | null>(null);
	getSession = () => this.sessionSignal();

	private logger = inject(LoggerService);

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

	switchToSessionByUserId(_userId: string): void {
		// НЕ используем этот метод для автоматического восстановления sid
		// sid должен устанавливаться только при явном выборе клиента
		// const sid = this.findSidByUserId(userId);
		// if (sid) {
		// 	location.hash = `sid=${sid}`;
		// 	location.reload(); // или sessionService.loadSessionFromHash()
		// } else {
		// 	this.logger.warn('Сессия с таким пользователем не найдена.');
		// }
		this.logger.warn(
			'switchToSessionByUserId: метод отключен - sid должен устанавливаться только при явном выборе клиента',
		);
	}

	// Old
	loadSessionFromHash(): void {
		const sid = this.getSessionIdFromHash();
		if (!sid) return;

		const raw = localStorage.getItem(`session_${sid}`);
		this.sessionSignal.set(raw ? JSON.parse(raw) : null);

		// accountDetail восстанавливается в AppComponent.restoreAccountDetailFromSid()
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

	// Универсальный апдейтер полей текущей сессии (по sid/текущему пользователю)
	public updateDataCurrentSession(partial: Partial<SessionData>): void {
		const current = this.sessionSignal();
		const userId = current?.user?.id ? String(current.user.id) : null;
		const sidFromHash = this.getSessionIdFromHash();
		const sid = sidFromHash ?? (userId ? this.findSidByUserId(userId) : null);
		if (!sid) return;

		const key = `session_${sid}`;
		try {
			const raw = localStorage.getItem(key);
			const stored: SessionData | null = raw ? JSON.parse(raw) : current;
			if (!stored) return;

			const next: SessionData = { ...stored, ...partial };
			localStorage.setItem(key, JSON.stringify(next));
			this.sessionSignal.set(next);
		} catch (err) {
			this.logger.warn('updateDataCurrentSession error', err);
		}
	}

	// Явно подгрузить сессию по userId и установить её в sessionSignal
	public loadSessionForUserId(userId: string): void {
		const sid = this.findSidByUserId(userId);
		if (!sid) return;
		const raw = localStorage.getItem(`session_${sid}`);
		if (!raw) return;
		try {
			const session: SessionData = JSON.parse(raw);
			this.sessionSignal.set(session);
		} catch (err) {
			this.logger.warn('loadSessionForUserId parse error', err);
		}
	}

	// Обновить basketActiveId для текущего пользователя/сессии (проксирует на универсальный метод)
	public updateCurrentUserBasketActiveId(basketId: number): void {
		this.updateDataCurrentSession({ basketActiveId: basketId });
	}

	logout(): void {
		const sid = this.getSessionIdFromHash();
		if (sid) {
			localStorage.removeItem(`session_${sid}`);
			// Удаляем также accountDetail связанный с этой сессией
			localStorage.removeItem(`accountDetail_${sid}`);
		}

		// Удалить только sid из hash из url
		if (window.location.hash.includes('sid=')) {
			const newHash = window.location.hash
				.replace(/sid=[^&]+&?/, '') // удаляет sid=... и возможный &
				.replace(/^#&/, '#') // если остался & в начале
				.replace(/&$/, ''); // если & в конце
			window.location.hash = newHash === '#' ? '' : newHash;
		}

		// Очистка всех сессий (оставлено на усмотрение вызывающей стороны)
		// this.authSessionService.clearAllSessions();

		this.sessionSignal.set(null);
	}

	isLoggedIn(): boolean {
		return !!this.getSession();
	}
}
