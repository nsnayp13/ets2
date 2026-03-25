import {
	Component,
	computed,
	HostListener,
	inject,
	signal,
	ViewChild,
	ElementRef,
} from '@angular/core';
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
import { HeaderSearchHistoryComponent } from '../header-search-history/header-search-history.component';
import { HeaderUserMenuComponent } from '../header-user-menu/header-user-menu.component';
import { GET_PRODUCT_SEARCH, GET_PRODUCTS_SEARCH } from '../../graphql';
import { ButtonModule } from 'primeng/button';
import { Popover } from 'primeng/popover';

/**
 * Header — компонент шапки публичной зоны.
 *
 * Содержит:
 * - поиск товаров (productSearch) с навигацией на OfferPage
 * - объединённый блок ЛК + chevron: клик по основной части → меню пользователя, по chevron → корзины
 */
@Component({
	selector: 'ets-header',
	standalone: true,
	imports: [
		CommonModule,
		FormsModule,
		RouterLink,
		BasketDropdownComponent,
		HeaderSearchHistoryComponent,
		HeaderUserMenuComponent,
		ButtonModule,
		Popover,
	],
	template: `
		<header
			class="fixed top-0 left-0 right-0 z-10000 flex items-center py-3 bg-white border-b border-gray-200 min-h-14"
		>
			<div class="max-w-7xl mx-auto grid w-full grid-cols-[auto_1fr_auto] items-center gap-2 md:grid-cols-[1fr_minmax(280px,40%)_1fr] md:gap-4">
				<!-- Логотип + слоган (левая колонка) -->
				<div class="flex min-w-0 shrink-0 items-center gap-2 md:gap-3">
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
					<p class="hidden max-w-[140px] text-[10px] font-semibold uppercase leading-tight tracking-wide text-[#22262d] md:block md:max-w-[180px] md:text-xs">
						ЗАПЧАСТИ ДЛЯ ГРУЗОВОЙ И СПЕЦИАЛИЗИРОВАННОЙ<br />ТЕХНИКИ
					</p>
				</div>

				<!-- Поиск: всегда по центру контейнера, не зависит от лого и кнопок -->
				<div #searchContainer class="relative flex min-w-0 items-center justify-center gap-1.5 md:gap-2">
					<div class="relative flex w-full min-w-0 max-w-full md:max-w-none md:flex-1 md:justify-center">
						<div
							class="flex min-w-0 flex-1 items-stretch overflow-hidden rounded-xl border border-gray-300 focus-within:border-[#e30613] focus-within:ring-2 focus-within:ring-[#e30613]/30"
						>
							<input
								type="text"
								placeholder="Поиск товара..."
								class="min-w-0 flex-1 border-0 bg-transparent px-3 py-2.5 text-sm focus:outline-none focus:ring-0"
								[class.pr-10]="isAuthenticated()"
								[ngModel]="searchQuery()"
								(ngModelChange)="searchQuery.set($event)"
								(keydown.enter)="onSearch()"
							/>
							<div class="flex shrink-0 items-center">
								@if (isAuthenticated()) {
									<div class="flex items-center px-1">
										<app-header-search-history ngSkipHydration />
									</div>
								}
								<button
									pButton
									type="button"
									icon="pi pi-search"
									class="p-button-rounded p-button-text p-button-sm mr-1  p-button-danger"
									[disabled]="searchLoading()"
									(click)="onSearch()"
									[title]="searchLoading() ? 'Поиск...' : 'Найти'"
									aria-label="Найти"
								></button>
							</div>
						</div>
					</div>

					@if (searchResults().length > 0) {
						<div
							class="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-md shadow-lg z-100 max-h-80 overflow-y-auto"
						>
							@for (item of searchResults(); track getSearchItemKey(item)) {
								<div
									class="flex items-center gap-2 px-3 py-2.5 cursor-pointer text-sm border-b border-gray-100 last:border-b-0 hover:bg-gray-100"
									(click)="onSelectProduct(item)"
								>
									<span class="font-semibold text-gray-900 min-w-[60px] shrink-0">
										{{ getSearchItemBrand(item) }}
									</span>
									<span class="text-blue-600 min-w-[80px] shrink-0">
										{{ getSearchItemOem(item) }}
									</span>
									<span class="text-gray-500 truncate flex-1 min-w-0">{{ getSearchItemName(item) }}</span>
								</div>
							}
						</div>
					}
				</div>

				<!-- ЛК + корзины: одна кнопка (меню пользователя) + chevron (список корзин) -->
				<div class="flex min-w-0 shrink-0 flex-row items-center justify-end gap-2 md:justify-end">
					@if (isAuthenticated()) {
						<div class="relative flex items-center">
							<ets-basket-dropdown
								#basketDrop
								[hideTriggers]="true"
								(popoverOpenChange)="basketPopoverOpen.set($event)"
							/>

							<div
								class="flex h-10 max-w-[152px] items-stretch overflow-hidden rounded-xl text-white shadow-sm ring-1 ring-black/5 md:max-w-[200px]"
								[ngClass]="lkBgClass()"
							>
								<button
									#userPopoverTrigger
									type="button"
									class="flex min-w-0 flex-1 items-center justify-start px-3 text-sm font-normal transition md:px-3"
									[ngClass]="lkHoverClass()"
									(click)="toggleUserPopover($event)"
									[title]="userName()"
									aria-label="Меню личного кабинета"
								>
									<span class="min-w-0 text-left max-md:hidden">
										<span class="block truncate leading-tight">{{ userName() }}</span>
										<span class="block truncate text-[11px] font-medium text-white/85 leading-tight">
											{{ activeBasketSum() | number: '1.0-0' : 'ru-RU' }} ₽
										</span>
									</span>
								</button>
								<div class="w-px shrink-0 self-center h-5 bg-white/30" aria-hidden="true"></div>
								<button
									type="button"
									class="flex w-8 shrink-0 items-center justify-center transition"
									[ngClass]="lkHoverClass()"
									(click)="toggleBasketPopover($event)"
									[attr.aria-expanded]="basketPopoverOpen()"
									aria-label="Корзины"
									aria-haspopup="true"
								>
									<span class="text-[10px] leading-none" aria-hidden="true">{{
										basketPopoverOpen() ? '▲' : '▼'
									}}</span>
								</button>
							</div>

							<p-popover
								#userPopover
								[appendTo]="'body'" 
								[baseZIndex]="10010"
								styleClass="user-popover !w-screen md:!w-full md:!max-w-7xl md:mx-auto bg-white rounded-lg shadow-lg border border-gray-200 p-4"
							>
								<ets-header-user-menu (closePopover)="userPopover.hide()" />
							</p-popover>
						</div>
					} @else {
						<a
							routerLink="/layout/auth/sign-in"
							class="inline-flex items-center justify-center h-10 rounded-xl bg-[#e30613] px-5 text-sm font-semibold text-white transition hover:bg-[#c80511]"
						>
							Войти
						</a>
					}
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
	readonly activeBasketSum = computed(() => this.basketStore.activeBasket()?.sum ?? 0);
	readonly isClientAccount = computed(
		() => this.accountStore.hasAccount() && !this.accountStore.isOwnAccount(),
	);
	readonly lkBgClass = computed(() => (this.isClientAccount() ? 'bg-[#e30613]' : 'bg-black'));
	readonly lkHoverClass = computed(() =>
		this.isClientAccount() ? 'hover:bg-[#c80511]' : 'hover:bg-neutral-800',
	);
	/** Открыт ли popover корзин (для chevron в объединённой кнопке). */
	readonly basketPopoverOpen = signal(false);

	@ViewChild('userPopover', { static: false }) userPopover!: Popover;
	@ViewChild('userPopoverTrigger', { static: false })
	userPopoverTrigger!: ElementRef<HTMLButtonElement>;
	@ViewChild('basketDrop', { static: false }) basketDrop?: BasketDropdownComponent;
	@ViewChild('searchContainer', { static: false }) searchContainerRef!: ElementRef<HTMLElement>;

	@HostListener('document:click', ['$event'])
	onDocumentClick(event: MouseEvent): void {
		if (
			this.searchResults().length > 0 &&
			this.searchContainerRef?.nativeElement &&
			!this.searchContainerRef.nativeElement.contains(event.target as Node)
		) {
			this.searchResults.set([]);
		}
	}

	toggleUserPopover(event: Event): void {
		if (!this.userPopover) return;
		this.basketDrop?.closeBasketPopover();
		this.userPopover.target =
			(event?.currentTarget as HTMLElement) ?? this.userPopoverTrigger?.nativeElement;
		this.userPopover.toggle(event);
	}

	toggleBasketPopover(event: Event): void {
		this.userPopover?.hide();
		this.basketDrop?.togglePopover(event);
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
