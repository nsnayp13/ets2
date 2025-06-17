import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { NotificationToastService } from '@shared/services/notification-toast.service';

@Injectable({ providedIn: 'root' })
export class AuthSessionService {
	constructor(private router: Router) {}

	public notificationToastService = inject(NotificationToastService);

	loginAsUser(id: string, email: string, _name: string | undefined): void {
		const sid = this.createSession({ id, email });
		location.hash = `sid=${sid}`;
		this.notificationToastService.addToast(`Запущенна сессия с пользователем ${email}`, 'ok');

		// this.router.navigateByUrl('/');
	}

	loginAsManager(userEmail: string): void {
		const sid = this.createSession({
			email: userEmail,
		});
		location.hash = `sid=${sid}`;

		this.router.navigateByUrl('/contacts');
	}

	private createSession(user: any): string {
		const sid = crypto.randomUUID();
		const sessionData = { token: 'fake-token', user };
		localStorage.setItem(`session_${sid}`, JSON.stringify(sessionData));
		return sid;
	}
}
