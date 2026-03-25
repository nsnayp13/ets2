import { Injectable, computed, effect, inject, signal, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { map } from 'rxjs/operators';
import { AccountStore } from './account.store';
import { GET_LOYALTY_ACCOUNT_CTX } from '../graphql';
import { LoggerService } from '../../../core/services/logger.service';

export interface LoyaltyAccountCtx {
	hasLoyalty: boolean;
	availablePoints: number;
}

/**
 * LoyaltyStore — уровень SiteLayout.
 *
 * Ответственность:
 * - данные бонусной программы для текущего аккаунта
 * - доступное количество баллов (loyaltyScope + ozonScope)
 * - подключена ли бонусная программа для аккаунта
 *
 * Ключевая модель:
 * - реактивно подписан на AccountStore
 * - загрузка происходит ТОЛЬКО когда установлен account
 * - при смене account: данные сбрасываются, загружаются заново
 *
 * Предоставляется на уровне SiteLayout компонента.
 */
@Injectable()
export class LoyaltyStore {
	private readonly accountStore = inject(AccountStore);
	private readonly apollo = inject(Apollo);
	private readonly logger = inject(LoggerService);
	private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

	// ── State ──────────────────────────────────────────────
	private readonly _ctx = signal<LoyaltyAccountCtx | null>(null);
	private readonly _loading = signal(false);
	private readonly _error = signal<string | null>(null);

	// ── Selectors ──────────────────────────────────────────
	readonly ctx = this._ctx.asReadonly();
	readonly loading = this._loading.asReadonly();
	readonly error = this._error.asReadonly();

	/** Подключена ли бонусная программа для текущего аккаунта. */
	readonly hasLoyalty = computed(() => this._ctx()?.hasLoyalty ?? false);

	/** Доступное количество баллов. */
	readonly availablePoints = computed(() => this._ctx()?.availablePoints ?? 0);

	/** Есть ли загруженные данные. */
	readonly isReady = computed(
		() => this.accountStore.hasAccount() && this._ctx() !== null && !this._loading(),
	);

	constructor() {
		if (this.isBrowser) {
			effect(() => {
				const detail = this.accountStore.accountDetail();
				const accountKey = this.accountStore.accountKey();

				// При смене аккаунта всегда очищаем, чтобы не показывать данные предыдущего
				if (!detail || !accountKey) {
					this.clear();
					return;
				}

				// Загружаем loyalty только если в accountDetail пришёл loyaltyEnabled: true (программа ETS)
				if (detail.loyaltyEnabled) {
					this.loadLoyaltyForAccount();
				} else {
					this.clear();
				}
			});
		}
	}

	/**
	 * Перезагружает данные бонусной программы.
	 */
	async refresh(): Promise<void> {
		const detail = this.accountStore.accountDetail();
		const accountKey = this.accountStore.accountKey();
		if (!accountKey || !detail?.loyaltyEnabled) return;

		await this.loadLoyaltyForAccount();
	}

	// ── Private ────────────────────────────────────────────

	private async loadLoyaltyForAccount(): Promise<void> {
		// Сначала очищаем, чтобы не показывать старые данные при смене аккаунта
		this.clear();
		this._loading.set(true);
		this._error.set(null);

		try {
			this.logger.info('[LoyaltyStore] Loading loyalty for account');
			const result = await firstValueFrom(
				this.apollo
					.query<{ loyaltyAccountCtx: LoyaltyAccountCtx }>({
						query: GET_LOYALTY_ACCOUNT_CTX,
						fetchPolicy: 'network-only',
					})
					.pipe(map(res => res.data?.loyaltyAccountCtx ?? null)),
			);

			if (result) {
				this._ctx.set(result);
			} else {
				this._ctx.set({ hasLoyalty: false, availablePoints: 0 });
			}
		} catch (err) {
			this.logger.error('[LoyaltyStore] Error loading loyalty', err);
			this._error.set(err instanceof Error ? err.message : 'Ошибка загрузки бонусов');
			this._ctx.set({ hasLoyalty: false, availablePoints: 0 });
		} finally {
			this._loading.set(false);
		}
	}

	private clear(): void {
		this._ctx.set(null);
		this._loading.set(false);
		this._error.set(null);
	}
}
