import { isPlatformBrowser } from '@angular/common';
import { inject, PLATFORM_ID } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthStore } from '../stores';

/**
 * RequiredAuthGuard — проверяет валидность Auth.
 *
 * Используется для:
 * - Offer Page
 * - Admin Pages
 *
 * На сервере (SSR) — всегда пропускает (localStorage недоступен).
 * На клиенте — дожидается init() AuthStore, затем проверяет isAuthenticated.
 */
export const requiredAuthGuard: CanActivateFn = async () => {
  const platformId = inject(PLATFORM_ID);

  // SSR: пропускаем — на сервере нет localStorage, авторизация проверится на клиенте
  if (!isPlatformBrowser(platformId)) {
    return true;
  }

  const authStore = inject(AuthStore);
  const router = inject(Router);

  // init() идемпотентен — если уже вызван, вернёт тот же промис
  await authStore.init();

  const authenticated = authStore.isAuthenticated();
  console.log('[NEW] requiredAuthGuard — isAuthenticated:', authenticated);

  if (authenticated) {
    return true;
  }

  return router.createUrlTree(['/auth/sign-in']);
};
