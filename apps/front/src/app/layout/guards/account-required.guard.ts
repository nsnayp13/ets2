import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AccountStore } from '../site-layout/stores';

/**
 * AccountRequiredGuard (опциональный).
 *
 * Проверяет, что account выбран.
 * Используется для страниц, которые требуют установленный account.
 *
 * ВАЖНО: Runtime-переключения (смена account) НЕ обрабатываются guard'ами,
 * а реализуются реактивной логикой store.
 */
export const accountRequiredGuard: CanActivateFn = () => {
  const accountStore = inject(AccountStore);
  const router = inject(Router);

  if (accountStore.hasAccount()) {
    return true;
  }

  return router.createUrlTree(['/']);
};
