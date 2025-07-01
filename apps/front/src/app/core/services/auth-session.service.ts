import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { NotificationToastService } from '@shared/services/notification-toast.service';

interface SessionUser {
	id?: string;
	email: string;
	name?: string;
}

interface SessionData {
	token: string;
	user: SessionUser;
}

@Injectable({ providedIn: 'root' })
export class AuthSessionService {
	constructor(private router: Router) {}

	public notificationToastService = inject(NotificationToastService);

	loginAsUser(id: string, email: string, name: string | undefined): void {
		if (this.sessionExistsByEmail(email)) {
			this.notificationToastService.addToast(
				`Сессия с пользователем ${email} уже существует`,
				'warning',
			);
			return;
		}
		const sid = this.createSession({ id, email, name });
		location.hash = `sid=${sid}`;
		this.notificationToastService.addToast(`Запущенна сессия с пользователем ${email}`, 'ok');
	}

	loginAsManager(userEmail: string): void {
		const sid = this.createSession({
			email: userEmail,
		});
		location.hash = `sid=${sid}`;

		this.router.navigateByUrl('/contacts');
	}

	private createSession(user: SessionUser, clearAll = false): string {
		if (clearAll) {
			//Очищаем все старые сессии
			Object.keys(localStorage)
				.filter(key => key.startsWith('session_'))
				.forEach(key => localStorage.removeItem(key));
		}

		const sid = crypto.randomUUID();
		const sessionData: SessionData = { token: 'fake-token', user };
		localStorage.setItem(`session_${sid}`, JSON.stringify(sessionData));
		return sid;
	}

	public clearAllSessions() {
		//Очищаем все старые сессии
		Object.keys(localStorage)
			.filter(key => key.startsWith('session_'))
			.forEach(key => localStorage.removeItem(key));
	}

	private sessionExistsByEmail(email: string): boolean {
		for (let i = 0; i < localStorage.length; i++) {
			const key = localStorage.key(i);
			if (key && key.startsWith('session_')) {
				const raw = localStorage.getItem(key);
				if (!raw) continue;
				try {
					const session = JSON.parse(raw);
					if (session.user?.email === email) {
						return true;
					}
				} catch {
					// ignore JSON parse errors
				}
			}
		}
		return false;
	}
}
