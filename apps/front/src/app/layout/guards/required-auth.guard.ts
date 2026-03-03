import { isPlatformBrowser } from '@angular/common';
import { inject, PLATFORM_ID } from '@angular/core';
import { CanActivateFn, Router, RouterStateSnapshot } from '@angular/router';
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
 * При редиректе на /layout/auth/sign-in передаётся returnUrl — страница, на которую пользователь пытался попасть.
 * После успешной авторизации выполняется переход по returnUrl.
 *
 * На сервере (SSR) — всегда пропускает (localStorage недоступен).
 * На клиенте — дожидается init() AuthStore, затем проверяет isAuthenticated и при необходимости роль.
 */
export function requiredAuthGuard(options?: RequiredAuthGuardOptions): CanActivateFn {
	return async (_route, state: RouterStateSnapshot) => {
		const platformId = inject(PLATFORM_ID);

		if (!isPlatformBrowser(platformId)) {
			return true;
		}

		const authStore = inject(AuthStore);
		const router = inject(Router);

		await authStore.init();

		const redirectToSignIn = () =>
			router.createUrlTree(['/layout/auth/sign-in'], {
				queryParams: { returnUrl: state.url },
			});

		if (!authStore.isAuthenticated()) {
			return redirectToSignIn();
		}

		if (options?.role != null) {
			const userRole = authStore.role();
			if (userRole !== options.role) {
				return redirectToSignIn();
			}
		}

		return true;
	};
}
