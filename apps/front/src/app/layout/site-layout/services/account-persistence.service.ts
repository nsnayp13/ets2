import { inject, Injectable, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { AccountKey } from '../../models';

const BASKET_STORAGE_PREFIX = 'basket_for_';

/**
 * AccountPersistence — логическая подсистема для чтения/записи
 * персистентного контекста (URL hash и localStorage).
 *
 * Все методы безопасны для SSR — на сервере возвращают null / ничего не делают.
 */
@Injectable()
export class AccountPersistenceService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  // ── URL Hash ───────────────────────────────────────────

  /**
   * Читает accountKey из текущего URL hash.
   * Формат hash: `#account_<id>` → accountKey = `account_<id>`
   */
  getAccountKeyFromHash(): AccountKey | null {
    if (!this.isBrowser) return null;

    const hash = window.location.hash;
    if (!hash) return null;

    const value = hash.substring(1);

    if (value === 'my_account') return 'my_account';
    if (value.startsWith('account_')) return value as AccountKey;

    return null;
  }

  /**
   * Извлекает числовой ID аккаунта из URL hash.
   * `#account_123` → `123`
   */
  getAccountIdFromHash(): number | null {
    const key = this.getAccountKeyFromHash();

    if (!key || key === 'my_account') return null;

    const id = Number(key.replace('account_', ''));
    return isNaN(id) ? null : id;
  }

  /**
   * Устанавливает hash в URL для указанного accountKey.
   * Для `my_account` — hash очищается (свой аккаунт = default).
   */
  setHash(accountKey: AccountKey): void {
    if (!this.isBrowser) return;

    if (accountKey === 'my_account') {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    } else {
      history.replaceState(null, '', `${window.location.pathname}${window.location.search}#${accountKey}`);
    }
  }

  /**
   * Очищает hash из URL.
   */
  clearHash(): void {
    if (!this.isBrowser) return;
    history.replaceState(null, '', window.location.pathname + window.location.search);
  }

  // ── localStorage (basketId) ────────────────────────────

  /**
   * Читает сохранённый basketId для указанного accountKey.
   */
  getBasketIdForAccount(accountKey: AccountKey): string | null {
    if (!this.isBrowser) return null;
    try {
      return localStorage.getItem(this.storageKey(accountKey));
    } catch {
      return null;
    }
  }

  /**
   * Сохраняет basketId для указанного accountKey.
   */
  setBasketIdForAccount(accountKey: AccountKey, basketId: string): void {
    if (!this.isBrowser) return;
    try {
      localStorage.setItem(this.storageKey(accountKey), basketId);
    } catch {
      // Storage может быть недоступен
    }
  }

  /**
   * Удаляет сохранённый basketId для указанного accountKey.
   */
  removeBasketIdForAccount(accountKey: AccountKey): void {
    if (!this.isBrowser) return;
    try {
      localStorage.removeItem(this.storageKey(accountKey));
    } catch {
      // Storage может быть недоступен
    }
  }

  // ── Private ────────────────────────────────────────────

  private storageKey(accountKey: AccountKey): string {
    return `${BASKET_STORAGE_PREFIX}${accountKey}`;
  }
}
