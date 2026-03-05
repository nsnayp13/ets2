import { Component, computed, inject, signal, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { map } from 'rxjs/operators';
import { ProductOutput, ProductSearch } from '../../../../../../../common/back-gql/graphql';
import { AuthStore } from '../../../stores';
import { AccountStore, BasketStore } from '../../stores';
import { BasketDropdownComponent } from '../basket-dropdown/basket-dropdown.component';
import { CityPlaqueComponent } from '../city-plaque/city-plaque.component';
import { HeaderSearchHistoryComponent } from '../header-search-history/header-search-history.component';
import { HeaderUserMenuComponent } from '../header-user-menu/header-user-menu.component';
import { GET_PRODUCT_SEARCH, GET_PRODUCTS_SEARCH } from '../../graphql';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { Popover } from 'primeng/popover';

/**
 * Header — компонент шапки публичной зоны.
 *
 * Содержит:
 * - поиск товаров (productSearch) с навигацией на OfferPage
 * - корзина
 * - кнопка пользователя (почта) → popover с меню (поиск аккаунта, выход)
 */
@Component({
	selector: 'ets-header',
	standalone: true,
	imports: [
		CommonModule,
		FormsModule,
		RouterLink,
		BasketDropdownComponent,
		CityPlaqueComponent,
		HeaderSearchHistoryComponent,
		HeaderUserMenuComponent,
		ButtonModule,
		InputTextModule,
		Popover,
	],
	template: `
		<header
			class="fixed top-0 left-0 right-0 z-10 flex items-center px-4 py-3 md:px-6 bg-white border-b border-gray-200 min-h-14"
		>
			<div class="max-w-7xl mx-auto flex flex-row w-full items-center gap-2 md:gap-4">
				<!-- Логотип -->
				<div class="font-semibold text-lg shrink-0">
					<a
						routerLink="/layout/main"
						class="no-underline text-gray-900 whitespace-nowrap"
					>
						<img
							src="https://siteapi.etsgroup.ru/logo.png"
							alt="Logo"
							class="h-10 md:h-12"
						/>
					</a>
				</div>

				<!-- Выбор города -->
				<div class="shrink-0" *ngIf="false">
					<ets-city-plaque />
				</div>

				<!-- Поиск: для всех (авторизованных — productSearch + история, неавторизованных — products без истории) -->
				<div class="relative flex items-center gap-1.5 flex-1 min-w-0">
					<div class="relative flex-1 flex items-center min-w-0" [class.pr-11]="isAuthenticated()">
						<input
							pInputText
							type="text"
							placeholder="Поиск товара..."
							class="flex-1 w-full min-w-0"
							[ngModel]="searchQuery()"
							(ngModelChange)="searchQuery.set($event)"
							(keydown.enter)="onSearch()"
						/>
						@if (isAuthenticated()) {
							<div class="absolute right-1 top-1/2 -translate-y-1/2 pointer-events-auto">
								<app-header-search-history />
							</div>
						}
					</div>
					<button
						pButton
						type="button"
						label="Найти"
						class="p-button-primary shrink-0 max-md:!hidden"
						[loading]="searchLoading()"
						[disabled]="searchLoading()"
						(click)="onSearch()"
					>
						Найти
					</button>

					@if (searchResults().length > 0) {
						<div
							class="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-md shadow-lg z-100 max-h-80 overflow-y-auto"
						>
							@for (item of searchResults(); track getSearchItemKey(item)) {
								<div
									class="flex items-center gap-2 px-3 py-2.5 cursor-pointer text-sm border-b border-gray-100 last:border-b-0 hover:bg-gray-100"
									(click)="onSelectProduct(item)"
								>
									<span class="font-semibold text-gray-900 min-w-[60px]">
										{{ getSearchItemBrand(item) }}
									</span>
									<span class="text-blue-600 min-w-[80px]">
										{{ getSearchItemOem(item) }}
									</span>
									<span class="text-gray-500 truncate">{{ getSearchItemName(item) }}</span>
								</div>
							}
						</div>
					}
				</div>

				<!-- Корзина + пользователь -->
				<div class="flex flex-row items-center gap-2 shrink-0">
					<ets-basket-dropdown *ngIf="isAuthenticated() && hasActiveBasket()" />

					<div class="flex items-center gap-2">
						@if (isAuthenticated()) {
							<!-- Мобильная: круглая иконка пользователя -->
							<button
								pButton
								type="button"
								class="p-button-outlined p-button-rounded w-10! h-10! p-0! md:hidden!"
								icon="pi pi-user"
								(click)="toggleUserPopover($event)"
								aria-label="Меню пользователя"
							>
								<span class="sr-only">Меню</span>
							</button>
							<!-- Десктоп: кнопка с email (скрыта на мобильной) -->
							<button
								#userPopoverTrigger
								pButton
								type="button"
								[label]="userName()"
								class="text-sm! truncate max-w-[120px] md:max-w-none max-md:!hidden md:!inline-flex"
								(click)="toggleUserPopover($event)"
							>
								{{ userName() }}
							</button>
							<p-popover
								#userPopover
								[appendTo]="'body'"
								styleClass="user-popover !w-screen md:!w-full md:!max-w-7xl md:mx-auto bg-white rounded-lg shadow-lg border border-gray-200 p-4"
							>
								<ets-header-user-menu (closePopover)="userPopover.hide()" />
							</p-popover>
						} @else {
							<a
								pButton
								routerLink="/layout/auth/sign-in"
								label="Войти"
								class="p-button-text p-button-sm"
							>
								Войти
							</a>
						}
					</div>
				</div>
			</div>
		</header>
	`,
})
export class HeaderComponent {
	private readonly authStore = inject(AuthStore);
	private readonly accountStore = inject(AccountStore);
	private readonly basketStore = inject(BasketStore);
	private readonly router = inject(Router);
	private readonly apollo = inject(Apollo);

	// ── Auth selectors ─────────────────────────────────────
	readonly isAuthenticated = this.authStore.isAuthenticated;
	readonly userName = computed(() => this.accountStore.accountDetail()?.email ?? '');

	// ── Basket selectors ───────────────────────────────────
	readonly hasActiveBasket = this.basketStore.hasActiveBasket;

	@ViewChild('userPopover', { static: false }) userPopover!: Popover;
	@ViewChild('userPopoverTrigger', { static: false })
	userPopoverTrigger!: ElementRef<HTMLButtonElement>;

	toggleUserPopover(event: Event): void {
		if (!this.userPopover) return;
		this.userPopover.target =
			(event?.currentTarget as HTMLElement) ?? this.userPopoverTrigger?.nativeElement;
		this.userPopover.toggle(event);
	}

	/** Результат поиска: ProductSearch (auth) или адаптированный ProductOutput (unauth) */
	readonly searchQuery = signal('');
	readonly searchResults = signal<SearchResultItem[]>([]);
	readonly searchLoading = signal(false);

	// ── Search handlers ────────────────────────────────────

	/**
	 * Запуск поиска: productSearch (auth) или products (unauth).
	 */
	async onSearch(): Promise<void> {
		const query = this.searchQuery().trim();
		if (!query) return;

		this.searchLoading.set(true);
		this.searchResults.set([]);

		try {
			const results = this.isAuthenticated()
				? await this.fetchProductSearch(query)
				: await this.fetchProductsSearch(query);
			this.searchResults.set(results);

			if (this.isAuthenticated()) {
				// Авторизованные: при одном результате — переход на OfferPage
				if (results.length === 1) {
					this.navigateToProduct(results[0]);
				}
			} else {
				// Неавторизованные: при одном результате — на product, при нескольких — на search-result-page
				if (results.length === 1) {
					this.navigateToProduct(results[0]);
				} else if (results.length > 1) {
					this.searchResults.set([]);
					this.searchQuery.set('');
					this.router.navigate(['/layout/search'], {
						queryParams: { q: query.trim() },
					});
				}
			}
		} catch {
			// Ошибка поиска — не логируем (no-console)
		} finally {
			this.searchLoading.set(false);
		}
	}

	/**
	 * Клик по результату поиска → навигация: auth → OfferPage, unauth → ProductPage.
	 */
	onSelectProduct(item: SearchResultItem): void {
		this.navigateToProduct(item);
	}

	getSearchItemKey(item: SearchResultItem): string | number {
		return item.id ?? `${item.brand}-${item.oem}`;
	}

	getSearchItemBrand(item: SearchResultItem): string {
		return item.brand;
	}

	getSearchItemOem(item: SearchResultItem): string {
		return item.oem;
	}

	getSearchItemName(item: SearchResultItem): string {
		return item.name;
	}

	/**
	 * Навигация: auth → offers, unauth → product.
	 */
	private navigateToProduct(item: SearchResultItem): void {
		this.searchResults.set([]);
		this.searchQuery.set('');

		const brand = item.brand;
		const oem = item.oem;
		if (!brand || !oem) return;

		if (this.isAuthenticated()) {
			this.router.navigate(['/layout/offers', brand, oem], {
				state: { hitId: item.hitId, productId: item.id },
			});
		} else {
			this.router.navigate(['/layout/product', brand, oem]);
		}
	}

	// ── Private ────────────────────────────────────────────

	private async fetchProductSearch(query: string): Promise<SearchResultItem[]> {
		const result$ = this.apollo
			.watchQuery<{ productSearch: ProductSearch[] }>({
				query: GET_PRODUCT_SEARCH,
				variables: { query },
				fetchPolicy: 'network-only',
			})
			.valueChanges.pipe(map(result => result.data?.productSearch ?? []));

		const list = await firstValueFrom(result$);
		return list.map(p => ({
			id: p.id,
			brand: p.brand ?? '',
			oem: p.oem ?? '',
			name: p.name ?? '',
			hitId: p.hitId,
		}));
	}

	/**
	 * Поиск без авторизации через products (oemSearch + nameSearch).
	 */
	private async fetchProductsSearch(query: string): Promise<SearchResultItem[]> {
		const trimmed = query.trim();
		if (!trimmed) return [];

		const productsQuery = (filter: { oemSearch?: string; nameSearch?: string }) =>
			firstValueFrom(
				this.apollo
					.query<{ products: ProductOutput[] }>({
						query: GET_PRODUCTS_SEARCH,
						variables: { filter },
						fetchPolicy: 'network-only',
						errorPolicy: 'all',
					})
					.pipe(map(r => r.data?.products ?? [])),
			);

		const [byOem, byName] = await Promise.all([
			productsQuery({ oemSearch: trimmed }),
			productsQuery({ nameSearch: trimmed }),
		]);

		const seen = new Set<string>();
		const merged: SearchResultItem[] = [];
		for (const p of [...byOem, ...byName]) {
			const id = Number(p.id);
			const key = String(p.id);
			if (seen.has(key)) continue;
			seen.add(key);
			merged.push({
				id,
				brand: p.brand?.code ?? p.brand?.name ?? '',
				oem: p.oem ?? '',
				name: p.name ?? '',
			});
		}
		return merged.slice(0, 20);
	}
}

/** Унифицированный элемент результата поиска (auth/unauth) */
interface SearchResultItem {
	id: number;
	brand: string;
	oem: string;
	name: string;
	hitId?: number;
}
