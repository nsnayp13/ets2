import { Injectable, computed, effect, inject, signal, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { of } from 'rxjs';
import { AccountDetail } from '@common/back-gql/graphql';
import { AccountKey, buildAccountKey } from '../../models';
import { AuthStore } from '../../stores';
import { AccountPersistenceService } from '../services';
import { LayoutAccountContext } from '../../services/layout-account-context.service';
import { ACCOUNT_DETAIL_QUERY } from '../graphql';

/**
 * AccountStore — уровень SiteLayout.
 *
 * Ответственность:
 * - хранение выбранного AccountDetail
 * - переключение account
 * - установка account по умолчанию (из AuthStore.defaultAccountId)
 * - синхронизация выбранного account с URL (hash)
 *
 * Правила:
 * - существует только при валидном Auth
 * - при logout — очищается
 * - может меняться runtime без смены route
 *
 * Предоставляется на уровне SiteLayout компонента.
 */
@Injectable()
export class AccountStore {
  private readonly authStore = inject(AuthStore);
  private readonly persistence = inject(AccountPersistenceService);
  private readonly accountContext = inject(LayoutAccountContext);
  private readonly apollo = inject(Apollo);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  // ── State ──────────────────────────────────────────────
  private readonly _accountDetail = signal<AccountDetail | null>(null);
  private readonly _loading = signal(false);
  private readonly _error = signal<string | null>(null);

  // ── Selectors ──────────────────────────────────────────

  /** Текущий AccountDetail (полная модель аккаунта). */
  readonly accountDetail = this._accountDetail.asReadonly();

  /** Загрузка данных аккаунта. */
  readonly loading = this._loading.asReadonly();

  /** Ошибка загрузки. */
  readonly error = this._error.asReadonly();

  /** Есть ли выбранный аккаунт. */
  readonly hasAccount = computed(() => !!this._accountDetail());

  /** ID текущего аккаунта. */
  readonly accountId = computed(() => this._accountDetail()?.id ?? null);

  /** Имя клиента текущего аккаунта. */
  readonly clientName = computed(() => this._accountDetail()?.clientName ?? null);

  /** Является ли текущий аккаунт собственным. */
  readonly isOwnAccount = computed(() => {
    const detail = this._accountDetail();
    const defaultId = this.authStore.defaultAccountId();
    if (!detail || defaultId === null) return false;
    return detail.id === defaultId;
  });

  /** Ключ текущего аккаунта для localStorage и hash. */
  readonly accountKey = computed<AccountKey | null>(() => {
    const detail = this._accountDetail();
    const defaultId = this.authStore.defaultAccountId();
    if (!detail || defaultId === null) return null;
    return buildAccountKey(detail.id, defaultId);
  });

  constructor() {
    // Реактивная очистка при потере авторизации (только в браузере)
    if (this.isBrowser) {
      effect(() => {
        if (!this.authStore.isAuthenticated()) {
          this.clear();
        }
      });
    }
  }

  // ── Actions ────────────────────────────────────────────

  /**
   * Инициализация при входе в SiteLayout.
   *
   * 1. Если в URL есть hash `#account_<id>` → загружаем AccountDetail по этому id
   * 2. Если hash отсутствует → загружаем AccountDetail по defaultAccountId из профиля
   */
  async init(): Promise<void> {
    if (this._loading()) return;

    this._loading.set(true);
    this._error.set(null);

    try {
      const defaultAccountId = this.authStore.defaultAccountId();
      console.log('[NEW] AccountStore.init() — defaultAccountId from profile:', defaultAccountId);

      if (defaultAccountId === null) {
        throw new Error('Нет defaultAccountId в профиле');
      }

      // Определяем accountId: из hash или default
      const accountIdFromHash = this.persistence.getAccountIdFromHash();
      const targetAccountId = accountIdFromHash ?? defaultAccountId;
      console.log('[NEW] AccountStore.init() — accountIdFromHash:', accountIdFromHash, '→ targetAccountId:', targetAccountId);

      // Загружаем AccountDetail через GraphQL
      const detail = await this.fetchAccountDetail(targetAccountId);
      console.log('[NEW] AccountStore.init() — AccountDetail loaded:', detail ? { id: detail.id, clientName: detail.clientName, email: detail.email } : null);

      if (detail) {
        this.applyAccount(detail);
      } else {
        // Аккаунт из hash не найден — fallback на default
        if (accountIdFromHash && accountIdFromHash !== defaultAccountId) {
          console.log('[NEW] AccountStore.init() — hash account not found, fallback to default:', defaultAccountId);
          const fallback = await this.fetchAccountDetail(defaultAccountId);
          if (fallback) {
            this.applyAccount(fallback);
          }
        }
      }
    } catch (err) {
      console.error('[NEW] AccountStore.init() — error:', err);
      this._error.set(err instanceof Error ? err.message : 'Ошибка загрузки аккаунта');
    } finally {
      this._loading.set(false);
      console.log('[NEW] AccountStore.init() — done, hasAccount:', this.hasAccount(), ', accountKey:', this.accountKey());
    }
  }

  /**
   * Переключение account (например, из Header).
   * Загружает AccountDetail по новому id, обновляет state и URL hash.
   */
  async switchAccount(accountId: number): Promise<void> {
    this._loading.set(true);
    this._error.set(null);

    try {
      const detail = await this.fetchAccountDetail(accountId);
      if (detail) {
        this.applyAccount(detail);
      }
    } catch (err) {
      this._error.set(err instanceof Error ? err.message : 'Ошибка переключения аккаунта');
    } finally {
      this._loading.set(false);
    }
  }

  /**
   * Полная очистка состояния (при logout).
   */
  clear(): void {
    this._accountDetail.set(null);
    this._loading.set(false);
    this._error.set(null);
    this.persistence.clearHash();
    this.accountContext.setAccountId(null);
  }

  // ── Private ────────────────────────────────────────────

  /**
   * Применяет AccountDetail: обновляет signal и URL hash.
   */
  private applyAccount(detail: AccountDetail): void {
    this._accountDetail.set(detail);
    this.accountContext.setAccountId(detail.id);

    const defaultId = this.authStore.defaultAccountId();
    if (defaultId !== null) {
      const key = buildAccountKey(detail.id, defaultId);
      this.persistence.setHash(key);
    }
  }

  /**
   * Загружает AccountDetail через GraphQL (повторяет вызов из ProfileGraphqlService).
   */
  private async fetchAccountDetail(accountId: number): Promise<AccountDetail | null> {
    const result$ = this.apollo
      .watchQuery<{ accountDetail: AccountDetail }>({
        query: ACCOUNT_DETAIL_QUERY,
        variables: { id: accountId },
        fetchPolicy: 'network-only',
      })
      .valueChanges.pipe(
        map((result) => result.data.accountDetail),
        catchError(() => of(null)),
      );

    return firstValueFrom(result$);
  }
}
