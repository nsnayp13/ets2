import { inject, Injectable, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { AccountDetail } from '@common/back-gql/graphql';

const STORAGE_KEY = 'ets_site_layout_account_recent';
const MAX_RECENT = 5;

/**
 * Хранит в localStorage до 5 последних уникальных выбранных AccountDetail.
 * Используется для блока «Недавние» под поиском клиента в меню пользователя.
 */
@Injectable()
export class AccountRecentService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  /**
   * Возвращает список недавних аккаунтов (новые первыми).
   */
  getRecent(): AccountDetail[] {
    if (!this.isBrowser) return [];

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];

      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];

      const list: AccountDetail[] = [];
      for (const item of parsed) {
        if (this.isAccountDetail(item)) {
          list.push(item);
        }
      }
      return list.slice(0, MAX_RECENT);
    } catch {
      return [];
    }
  }

  /**
   * Добавляет аккаунт в начало списка. Дубликаты по id убираются, хранится не более MAX_RECENT.
   */
  addRecent(detail: AccountDetail): void {
    if (!this.isBrowser) return;

    const recent = this.getRecent();
    const filtered = recent.filter((r) => r.id !== detail.id);
    const next = [detail, ...filtered].slice(0, MAX_RECENT);

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Storage может быть недоступен
    }
  }

  private isAccountDetail(value: unknown): value is AccountDetail {
    return (
      typeof value === 'object' &&
      value !== null &&
      typeof (value as AccountDetail).id === 'number' &&
      typeof (value as AccountDetail).email === 'string' &&
      typeof (value as AccountDetail).clientName === 'string'
    );
  }
}
