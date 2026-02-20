import { isPlatformBrowser } from '@angular/common';
import { inject, PLATFORM_ID } from '@angular/core';
import { CanActivateFn } from '@angular/router';
import { AuthStore } from '../stores';

/**
 * OptionalAuthGuard — только запускает authStore.init(), не требует авторизации и не редиректит.
 *
 * Использование: на корневом маршруте SiteLayout (layout/...).
 * Если в localStorage есть токен — профиль подгрузится; если нет — маршрут всё равно открывается.
 * Дочерние маршруты при необходимости защищаются requiredAuthGuard().
 *
 * На сервере (SSR) — всегда пропускает (localStorage недоступен).
 */
export const optionalAuthGuard: CanActivateFn = async () => {
	const platformId = inject(PLATFORM_ID);

	if (!isPlatformBrowser(platformId)) {
		return true;
	}

	const authStore = inject(AuthStore);
	await authStore.init();

	return true;
};
