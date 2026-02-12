import { Injectable, computed, inject, signal, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { map } from 'rxjs/operators';
import { ProfileModel } from '@common/back-gql/graphql';
import { GET_PROFILE } from '../graphql';

const ACCESS_TOKEN_KEY = 'access_token';

/**
 * AuthStore — глобальный singleton (root).
 *
 * Ответственность:
 * - проверка наличия access_token в localStorage
 * - загрузка профиля (ProfileModel) через GraphQL
 * - хранение профиля
 * - logout
 * - глобальная навигация при потере авторизации
 *
 * НЕ знает про Account и Basket.
 * НЕ зависит от сервисов вне папки layout.
 */
@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly router = inject(Router);
  private readonly apollo = inject(Apollo);
  private readonly platformId = inject(PLATFORM_ID);

  // ── State ──────────────────────────────────────────────
  private readonly _profile = signal<ProfileModel | null>(null);
  private readonly _isInitialized = signal(false);

  /**
   * Единый промис инициализации.
   * Гарантирует что init() вызовется ровно один раз,
   * а все последующие вызовы получат тот же промис.
   */
  private _initPromise: Promise<void> | null = null;

  // ── Selectors ──────────────────────────────────────────

  /** Профиль текущего пользователя (ProfileModel). */
  readonly profile = this._profile.asReadonly();

  /** Инициализация завершена (профиль загружен или подтверждено отсутствие токена). */
  readonly isInitialized = this._isInitialized.asReadonly();

  /** Есть ли валидная авторизация (токен + профиль загружен). */
  readonly isAuthenticated = computed(() => !!this._profile());

  /** accountId из профиля (свой аккаунт по умолчанию). */
  readonly defaultAccountId = computed(() => this._profile()?.accountId ?? null);

  /** email из профиля. */
  readonly email = computed(() => this._profile()?.email ?? null);

  /** Роль из профиля. */
  readonly role = computed(() => this._profile()?.role ?? null);

  // ── Actions ────────────────────────────────────────────

  /**
   * Инициализация сессии.
   * Идемпотентна — повторные вызовы возвращают тот же промис.
   *
   * 1. Читает access_token из localStorage
   * 2. Если токен есть — делает getProfile через GraphQL
   * 3. Сохраняет ProfileModel в signal
   */
  init(): Promise<void> {
    if (this._initPromise) {
      console.log('[NEW] AuthStore.init() — already initializing/initialized, returning existing promise');
      return this._initPromise;
    }

    this._initPromise = this.performInit();
    return this._initPromise;
  }

  /**
   * Устанавливает профиль после успешного логина.
   * Токен уже должен быть сохранён в localStorage (это делает AuthenticationService).
   */
  setProfile(profile: ProfileModel): void {
    this._profile.set(profile);
    this._isInitialized.set(true);
  }

  /**
   * Полный logout: очистка состояния + навигация.
   */
  logout(): void {
    this.clearState();
    this._initPromise = null; // Сбрасываем, чтобы после повторного логина init() сработал заново
    this.removeAccessToken();
    this.router.navigate(['/auth/sign-in']);
  }

  // ── Private ────────────────────────────────────────────

  private async performInit(): Promise<void> {
    try {
      const accessToken = this.getAccessToken();
      console.log('[NEW] AuthStore.init() — access_token:', accessToken ? `found (${accessToken.substring(0, 20)}...)` : 'MISSING');

      if (!accessToken) {
        console.log('[NEW] AuthStore.init() — no token, skipping profile fetch');
        return;
      }

      console.log('[NEW] AuthStore.init() — fetching profile...');
      const profile = await this.fetchProfile();

      if (profile) {
        console.log('[NEW] AuthStore.init() — profile OK:', { accountId: profile.accountId, email: profile.email, role: profile.role });
        this._profile.set(profile);
      } else {
        console.warn('[NEW] AuthStore.init() — profile request returned null');
      }
    } catch (err) {
      console.error('[NEW] AuthStore.init() — FAILED:', err);
      this.clearState();
    } finally {
      this._isInitialized.set(true);
      console.log('[NEW] AuthStore.init() — DONE, isAuthenticated:', this.isAuthenticated());
    }
  }

  private clearState(): void {
    this._profile.set(null);
  }

  /**
   * Читает access_token из localStorage.
   * LocalStorageService сохраняет через JSON.stringify, поэтому читаем через JSON.parse.
   */
  private getAccessToken(): string | null {
    if (!isPlatformBrowser(this.platformId)) {
      return null;
    }
    try {
      const raw = localStorage.getItem(ACCESS_TOKEN_KEY);
      if (!raw) return null;

      // LocalStorageService.setItem делает JSON.stringify, поэтому токен хранится как "\"abc...\""
      // Но если токен был записан напрямую (без stringify), raw уже будет строкой
      try {
        const parsed = JSON.parse(raw);
        return typeof parsed === 'string' ? parsed : null;
      } catch {
        // Если JSON.parse упал — значит raw уже чистая строка (записан без stringify)
        return raw;
      }
    } catch {
      return null;
    }
  }

  /**
   * Удаляет access_token из localStorage.
   */
  private removeAccessToken(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    try {
      localStorage.removeItem(ACCESS_TOKEN_KEY);
      localStorage.removeItem('user');
    } catch {
      // Storage может быть недоступен
    }
  }

  /**
   * Загрузка профиля через Apollo getProfile query.
   * Ошибки НЕ глотаются — пробрасываются наверх для логирования.
   */
  private async fetchProfile(): Promise<ProfileModel | null> {
    const result$ = this.apollo
      .watchQuery<{ profile: ProfileModel }>({
        query: GET_PROFILE,
        fetchPolicy: 'network-only',
      })
      .valueChanges.pipe(
        map((result) => result.data?.profile ?? null),
      );

    return firstValueFrom(result$);
  }
}
