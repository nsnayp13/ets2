import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { BasketStore } from '../site-layout/stores';

/**
 * BasketReadyGuard (опциональный).
 *
 * Гарантирует, что корзина загружена перед входом на Offer Page.
 *
 * ВАЖНО: Runtime-переключения (смена account) НЕ обрабатываются guard'ами,
 * а реализуются реактивной логикой store.
 */
export const basketReadyGuard: CanActivateFn = () => {
  const basketStore = inject(BasketStore);
  const router = inject(Router);

  if (basketStore.isReady()) {
    return true;
  }

  return router.createUrlTree(['/']);
};
