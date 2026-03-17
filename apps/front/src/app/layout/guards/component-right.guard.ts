import { isPlatformBrowser } from '@angular/common';
import { inject, PLATFORM_ID } from '@angular/core';
import { CanActivateFn, Router, RouterStateSnapshot } from '@angular/router';
import { AuthStore } from '../stores';

/**
 * Guard: доступ к роуту только при наличии в profile.componentRights ключа (name) с указанным значением.
 * Обычно используется вместе с requiredAuthGuard (сначала авторизация, затем проверка права).
 *
 * Пример: canActivate: [requiredAuthGuard({ role: 'MANAGER' }), componentRightGuard('rightsAccess')]
 */
export function componentRightGuard(requiredKey: string): CanActivateFn {
	return async (_route, state: RouterStateSnapshot) => {
		const platformId = inject(PLATFORM_ID);
		if (!isPlatformBrowser(platformId)) {
			return true;
		}

		const authStore = inject(AuthStore);
		const router = inject(Router);

		await authStore.init();

		if (!authStore.isAuthenticated()) {
			return router.createUrlTree(['/layout/auth/sign-in'], {
				queryParams: { returnUrl: state.url },
			});
		}

		if (!authStore.hasComponentRight(requiredKey)) {
			// Нет права — редирект в админку (главную)
			return router.createUrlTree(['/layout/admin']);
		}

		return true;
	};
}
