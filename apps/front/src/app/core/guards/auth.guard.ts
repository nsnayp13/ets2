import { inject, Injectable, PLATFORM_ID } from '@angular/core';
import { CanActivate, Router } from '@angular/router';

import { filter, map, Observable, of, take } from 'rxjs';
import { AuthenticationService } from '../services/authentication.service';
import { isPlatformServer } from '@angular/common';
import { UserSignalStore } from '../../shared/signal-store/user.signal-store';

@Injectable({
	providedIn: 'root',
})
export class AuthGuard implements CanActivate {
	private platformId = inject(PLATFORM_ID);
	private userStore = inject(UserSignalStore);
	private router = inject(Router);
	private authenticationService = inject(AuthenticationService);

	/**
	 * Проверяет наличие авторизации.
	 * Только проверяет, не восстанавливает авторизацию.
	 */
	canActivate(): Observable<boolean> {
		if (isPlatformServer(this.platformId)) {
			return of(true); // На сервере всегда разрешаем, чтобы избежать редиректа
		}

		// Ждем завершения restoreAuth() — иначе guard может сработать до загрузки пользователя
		return this.authenticationService.authRestored.pipe(
			filter(restored => restored),
			take(1),
			map(() => {
				// Проверяем stores напрямую (основной источник данных)
				const user = this.userStore.user();
				if (user && user.id) {
					return true;
				}

				// Fallback на user$ для обратной совместимости
				const userFromSubject = this.authenticationService.userValue;
				if (userFromSubject && userFromSubject.id) {
					return true;
				}

				// Нет авторизации - редирект на страницу входа
				this.router.navigate(['/layout/auth/sign-in']);
				return false;
			}),
		);
	}
}
