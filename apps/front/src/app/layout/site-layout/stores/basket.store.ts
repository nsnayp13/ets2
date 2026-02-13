import { Injectable, computed, effect, inject, signal, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { map } from 'rxjs/operators';
import { BasketModel } from '@common/back-gql/graphql';
import { AccountKey } from '../../models';
import { AccountStore } from './account.store';
import { AccountPersistenceService } from '../services';
import { GET_BASKETS, CREATE_BASKET, ADD_ITEM_TO_BASKET, REMOVE_ITEM_FROM_BASKET } from '../graphql';

/**
 * BasketStore — уровень SiteLayout.
 *
 * Ответственность:
 * - активная корзина текущего account
 * - статус загрузки корзины
 * - производные данные (сумма, кол-во товаров)
 *
 * Ключевая модель:
 * - реактивно подписан на AccountStore
 * - загрузка корзин происходит ТОЛЬКО когда установлен account
 * - при смене account: старая корзина сбрасывается, загружается новый список
 * - выбор активной корзины: localStorage → первая из списка
 *
 * Предоставляется на уровне SiteLayout компонента.
 */
@Injectable()
export class BasketStore {
  private readonly accountStore = inject(AccountStore);
  private readonly persistence = inject(AccountPersistenceService);
  private readonly apollo = inject(Apollo);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  // ── State ──────────────────────────────────────────────
  private readonly _baskets = signal<BasketModel[]>([]);
  private readonly _activeBasket = signal<BasketModel | null>(null);
  private readonly _loading = signal(false);
  private readonly _error = signal<string | null>(null);

  // ── Selectors ──────────────────────────────────────────
  readonly baskets = this._baskets.asReadonly();
  readonly activeBasket = this._activeBasket.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();

  /** Есть ли загруженная активная корзина. */
  readonly hasActiveBasket = computed(() => !!this._activeBasket());

  /** ID активной корзины. */
  readonly activeBasketId = computed(() => this._activeBasket()?.id ?? null);

  /** Название активной корзины. */
  readonly activeBasketTitle = computed(() => this._activeBasket()?.title ?? null);

  /** Сумма активной корзины (из BasketModel.sum). */
  readonly activeBasketSum = computed(() => this._activeBasket()?.sum ?? 0);

  /** Количество офферов (товаров) в активной корзине. */
  readonly totalItems = computed(() => {
    const basket = this._activeBasket();
    if (!basket) return 0;
    return basket.offers?.length ?? 0;
  });

  /** Корзина и аккаунт полностью загружены и готовы. */
  readonly isReady = computed(
    () => this.accountStore.hasAccount() && this.hasActiveBasket() && !this._loading()
  );

  constructor() {
    // Реактивная подписка на смену account (только в браузере)
    if (this.isBrowser) {
      effect(() => {
        const detail = this.accountStore.accountDetail();
        const accountKey = this.accountStore.accountKey();

        if (detail && accountKey) {
          this.loadBasketsForAccount(accountKey);
        } else {
          this.clear();
        }
      });
    }
  }

  // ── Actions ────────────────────────────────────────────

  /**
   * Выбирает активную корзину вручную (например, из UI).
   * Записывает выбор в localStorage.
   */
  selectBasket(basket: BasketModel): void {
    const accountKey = this.accountStore.accountKey();
    if (!accountKey) return;

    this._activeBasket.set(basket);
    this.persistence.setBasketIdForAccount(accountKey, String(basket.id));
    console.log('[NEW] BasketStore — manually selected basket:', basket.id, basket.title);
  }

  /**
   * Создаёт новую корзину, перезагружает список и делает её активной.
   */
  async createBasket(title: string): Promise<void> {
    const accountKey = this.accountStore.accountKey();
    if (!accountKey) return;

    console.log('[NEW] BasketStore — creating basket:', title);

    const result$ = this.apollo
      .mutate<{ createBasket: BasketModel }>({
        mutation: CREATE_BASKET,
        variables: { title, visible: true },
      })
      .pipe(map((result) => result.data?.createBasket ?? null));

    const created = await firstValueFrom(result$);
    if (!created) return;

    console.log('[NEW] BasketStore — created basket:', created.id, created.title);

    // Перезагружаем все корзины с бека
    const baskets = await this.fetchBaskets();
    this._baskets.set(baskets);

    // Делаем новую активной
    const newActive = baskets.find((b) => String(b.id) === String(created.id)) ?? created;
    this._activeBasket.set(newActive);
    this.persistence.setBasketIdForAccount(accountKey, String(newActive.id));

    console.log('[NEW] BasketStore — new basket active:', newActive.id, newActive.title);
  }

  /**
   * Добавляет позицию в активную корзину. После успеха перезагружает список корзин.
   */
  async addItemToBasket(params: {
    offerId: number;
    hitId: number;
    qty: number;
    price: number;
    avia?: boolean;
  }): Promise<boolean> {
    const basketId = this._activeBasket()?.id;
    if (!basketId) {
      console.warn('[NEW] BasketStore — addItemToBasket: нет активной корзины');
      return false;
    }

    try {
      const result$ = this.apollo.mutate<{ basketAddItem: { id: string } }>({
        mutation: ADD_ITEM_TO_BASKET,
        variables: {
          basketId: Number(basketId),
          offerId: params.offerId,
          hitId: params.hitId,
          qty: params.qty,
          price: params.price,
          avia: params.avia ?? false,
        },
        fetchPolicy: 'network-only',
      }).pipe(map((res) => !!res.data?.basketAddItem?.id));

      const success = await firstValueFrom(result$);
      if (success) await this.refreshBaskets();
      return success;
    } catch (err) {
      console.error('[NEW] BasketStore — addItemToBasket error:', err);
      return false;
    }
  }

  /**
   * Удаляет позицию из активной корзины по offerId. После успеха перезагружает список корзин.
   */
  async removeItemFromBasket(offerId: number): Promise<boolean> {
    const basketId = this._activeBasket()?.id;
    if (!basketId) return false;

    try {
      const result$ = this.apollo.mutate<{ basketRemoveItem: boolean }>({
        mutation: REMOVE_ITEM_FROM_BASKET,
        variables: { basketId: Number(basketId), offerId },
        fetchPolicy: 'network-only',
      }).pipe(map((res) => res.data?.basketRemoveItem === true));

      const success = await firstValueFrom(result$);
      if (success) await this.refreshBaskets();
      return success;
    } catch {
      return false;
    }
  }

  /**
   * Перезагружает список корзин с сервера и обновляет активную корзину (по текущему id).
   */
  async refreshBaskets(): Promise<void> {
    const accountKey = this.accountStore.accountKey();
    const activeId = this._activeBasket()?.id;
    if (!accountKey || activeId == null) return;

    const baskets = await this.fetchBaskets();
    this._baskets.set(baskets);
    const next = baskets.find((b) => String(b.id) === String(activeId)) ?? baskets[0] ?? null;
    if (next) {
      this._activeBasket.set(next);
      this.persistence.setBasketIdForAccount(accountKey, String(next.id));
    }
  }

  // ── Private ────────────────────────────────────────────

  /**
   * Загружает список корзин через GraphQL и выбирает активную.
   *
   * Правила выбора активной корзины:
   * 1. Пытаемся восстановить из localStorage по accountKey
   * 2. Если не найдена — выбираем первую
   * 3. Обновляем localStorage
   */
  private async loadBasketsForAccount(accountKey: AccountKey): Promise<void> {
    this._activeBasket.set(null);
    this._baskets.set([]);
    this._loading.set(true);
    this._error.set(null);

    try {
      console.log('[NEW] BasketStore — loading baskets for accountKey:', accountKey);
      const baskets = await this.fetchBaskets();
      this._baskets.set(baskets);

      console.log('[NEW] BasketStore — loaded', baskets.length, 'baskets');

      if (baskets.length === 0) {
        this._activeBasket.set(null);
        return;
      }

      // Восстановление активной корзины из localStorage
      const savedBasketId = this.persistence.getBasketIdForAccount(accountKey);
      let activeBasket: BasketModel | null = null;

      if (savedBasketId) {
        activeBasket = baskets.find((b) => String(b.id) === savedBasketId) ?? null;
      }

      // Если не найдена — выбираем первую
      if (!activeBasket) {
        activeBasket = baskets[0];
      }

      this._activeBasket.set(activeBasket);
      this.persistence.setBasketIdForAccount(accountKey, String(activeBasket.id));

      console.log('[NEW] BasketStore — active basket:', activeBasket.id, activeBasket.title, '| sum:', activeBasket.sum);
    } catch (err) {
      console.error('[NEW] BasketStore — error loading baskets:', err);
      this._error.set(err instanceof Error ? err.message : 'Ошибка загрузки корзин');
    } finally {
      this._loading.set(false);
    }
  }

  /**
   * Полная очистка состояния.
   */
  private clear(): void {
    this._baskets.set([]);
    this._activeBasket.set(null);
    this._loading.set(false);
    this._error.set(null);
  }

  /**
   * Загрузка корзин через Apollo GET_BASKETS query.
   * Повторяет вызов из BootstrapService.
   */
  private async fetchBaskets(): Promise<BasketModel[]> {
    const result$ = this.apollo
      .watchQuery<{ baskets: BasketModel[] }>({
        query: GET_BASKETS,
        fetchPolicy: 'network-only',
      })
      .valueChanges.pipe(
        map((result) => result.data?.baskets ?? []),
      );

    return firstValueFrom(result$);
  }
}
