import { isPlatformBrowser } from '@angular/common';
import { inject, PLATFORM_ID } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthStore } from '../stores';

export interface RequiredAuthGuardOptions {
	/** Если задано — дополнительно проверяется, что роль пользователя из профиля совпадает. */
	role?: string;
}

/**
 * RequiredAuthGuard — проверяет авторизацию и опционально роль из профиля.
 *
 * Использование:
 * - requiredAuthGuard() — только проверка isAuthenticated
 * - requiredAuthGuard({ role: 'MANAGER' }) — проверка авторизации и что profile.role === 'MANAGER'
 *
 * На сервере (SSR) — всегда пропускает (localStorage недоступен).
 * На клиенте — дожидается init() AuthStore, затем проверяет isAuthenticated и при необходимости роль.
 */
export function requiredAuthGuard(options?: RequiredAuthGuardOptions): CanActivateFn {
	return async () => {
		const platformId = inject(PLATFORM_ID);

		if (!isPlatformBrowser(platformId)) {
			return true;
		}

		const authStore = inject(AuthStore);
		const router = inject(Router);

		await authStore.init();

		if (!authStore.isAuthenticated()) {
			return router.createUrlTree(['/auth/sign-in']);
		}

		if (options?.role != null) {
			const userRole = authStore.role();
			if (userRole !== options.role) {
				return router.createUrlTree(['/auth/sign-in']);
			}
		}

		return true;
	};
}
