import { Component, inject, OnInit, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { map } from 'rxjs/operators';
import {
	AccountDetail,
	AccountSearch,
	BasketModel,
} from '../../../../../../../common/back-gql/graphql';
import { AuthStore } from '../../../stores';
import { AccountStore, BasketStore, LoyaltyStore } from '../../stores';
import { AccountRecentService } from '../../services';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { GET_ACCOUNT_SEARCH } from '../../graphql';

/**
 * Контент popover меню пользователя в header.
 * - Текущий пользователь (email)
 * - Поиск аккаунта (клиента) для входа под ним (только для MANAGER)
 * - Кнопка «Выйти»
 *
 * Эмитит closePopover когда нужно закрыть popover (после смены аккаунта или выхода).
 */
@Component({
	selector: 'ets-header-user-menu',
	standalone: true,
	imports: [CommonModule, FormsModule, RouterLink, ButtonModule, InputTextModule],
	template: `
		<div class="flex flex-col md:flex-row gap-4 justify-between">
			<div class="flex flex-col items-start">
				<a
					routerLink="/layout/profile/orders"
					pButton
					type="button"
					icon="pi pi-shopping-cart"
					class="p-button-text p-button-sm"
					(click)="closePopover.emit()"
				>
					Заказы
				</a>
				<a
					routerLink="/layout/profile/baskets"
					pButton
					type="button" 
					icon="pi pi-shopping-bag"
					class="p-button-text p-button-sm"
					(click)="closePopover.emit()"
				>
					Корзины
				</a>
				<a
					routerLink="/layout/profile/settlements"
					pButton
					type="button"
					icon="pi pi-list"
					class="p-button-text p-button-sm"
					(click)="closePopover.emit()"
				>
					Взаиморасчёты
				</a>
				<a
					routerLink="/layout/profile/refunds"
					queryParamsHandling="merge"
					pButton
					type="button"
					icon="pi pi-replay"
					class="p-button-text p-button-sm"
					(click)="closePopover.emit()"
				>
					Возвраты
				</a>
				@if (canUseApi()) {
					<a
						routerLink="/layout/profile/api"
						pButton
						type="button"
						icon="pi pi-code"
						class="p-button-text p-button-sm"
						(click)="closePopover.emit()"
					>
						API
					</a>
				}
				@if (isManager()) {
					<a
						routerLink="/layout/admin"
						pButton
						type="button"
						icon="pi pi-cog"
						class="p-button-text p-button-sm"
						(click)="closePopover.emit()"
					>
						Админ панель
					</a>
				}

				<div class="w-full mt-2 pt-2 border-t border-gray-200">
					<a
						routerLink="/layout/profile/baskets"
						pButton
						type="button"
						icon="pi pi-shopping-cart"
						class="p-button-text p-button-sm"
						(click)="closePopover.emit()"
					>
						Перейти в корзину
					</a>

					<div
						class="mt-1 border border-gray-200 rounded-md divide-y divide-gray-100 max-h-40 overflow-y-auto"
					>
						@for (basket of basketStore.baskets(); track basket.id) {
							<button
								type="button"
								class="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 transition-colors flex items-center gap-2"
								[class.bg-blue-50]="basket.id === basketStore.activeBasketId()"
								(click)="onSelectBasket(basket)"
							>
								<span class="font-medium text-gray-900 flex-1 truncate">
									{{ basket.title }}
								</span>
								<span class="text-xs text-gray-500 whitespace-nowrap">
									{{ basket.offers.length }} шт.
								</span>
							</button>
						}
					</div>
				</div>

				<button
					pButton
					type="button"
					icon="pi pi-sign-out"
					class="p-button-text p-button-sm"
					(click)="onLogout()"
				>
					Выйти
				</button>
			</div>

			<!-- <div class="text-sm font-medium text-gray-700 truncate" [title]="userName()">
				{{ userName() }}
			</div> -->

			@if (isManager()) {
				<div class="flex flex-col gap-2">
					<label for="accountSearchInput" class="text-xs font-medium text-gray-500">
						Войти под клиентом
					</label>
					<input
						id="accountSearchInput"
						pInputText
						type="text"
						placeholder="Поиск по email или названию..."
						class="w-full"
						[ngModel]="accountSearchQuery()"
						(ngModelChange)="accountSearchQuery.set($event)"
						(keydown.enter)="onAccountSearch()"
					/>
					<button
						pButton
						type="button"
						label="Найти"
						class="p-button-outlined p-button-sm"
						[loading]="accountSearchLoading()"
						[disabled]="accountSearchLoading() || !accountSearchQuery().trim()"
						(click)="onAccountSearch()"
					>
						Найти
					</button>

					@if (recentAccounts().length > 0) {
						<div class="flex flex-col gap-1">
							<span class="text-xs text-gray-500">Недавние</span>
							<div
								class="border border-gray-200 rounded-md divide-y divide-gray-100 max-h-40 overflow-y-auto"
							>
								@for (acc of recentAccounts(); track acc.id) {
									<button
										type="button"
										class="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 transition-colors flex flex-col gap-0.5"
										(click)="onSelectRecentAccount(acc)"
									>
										<span class="font-medium text-gray-900">
											{{ acc.clientName || acc.email }}
										</span>
										<span class="text-xs text-gray-500">{{ acc.email }}</span>
									</button>
								}
							</div>
						</div>
					}

					@if (accountSearchResults().length > 0) {
						<div
							class="border border-gray-200 rounded-md divide-y divide-gray-100 max-h-48 overflow-y-auto"
						>
							@for (acc of accountSearchResults(); track acc.id) {
								<button
									type="button"
									class="w-full text-left px-3 py-2.5 text-sm hover:bg-gray-50 transition-colors flex flex-col gap-0.5"
									(click)="onSelectAccount(acc)"
								>
									<span class="font-medium text-gray-900">
										{{ acc.clientName ?? acc.email }}
									</span>
									<span class="text-xs text-gray-500">{{ acc.email }}</span>
								</button>
							}
						</div>
					}

					@if (isNotOwnAccount()) {
						<button
							pButton
							type="button"
							label="Войти под собой"
							icon="pi pi-user"
							class="p-button-outlined p-button-sm w-full"
							[loading]="accountStore.loading()"
							(click)="onSwitchToOwnAccount()"
						>
							Войти под собой
						</button>
					}
				</div>
			}
		</div>
		@if (loyaltyStore.hasLoyalty()) {
			<div class="text-xs text-amber-700 bg-amber-50 px-3 py-2 rounded-md font-onest">
				Бонусная система: у вас
				{{ loyaltyStore.availablePoints() | number: '1.0-0' : 'ru-RU' }} баллов
			</div>
		}
	`,
})
export class HeaderUserMenuComponent implements OnInit {
	private readonly authStore = inject(AuthStore);
	readonly accountStore = inject(AccountStore);
	readonly basketStore = inject(BasketStore);
	readonly loyaltyStore = inject(LoyaltyStore);
	private readonly apollo = inject(Apollo);
	private readonly recentService = inject(AccountRecentService);

	/** Родитель должен закрыть popover при emit. */
	closePopover = output<void>();

	readonly isManager = () => this.authStore.role() === 'MANAGER';
	readonly isNotOwnAccount = () =>
		this.accountStore.hasAccount() && !this.accountStore.isOwnAccount();
	readonly userName = () => this.accountStore.accountDetail()?.email ?? '';
	readonly canUseApi = () => this.accountStore.accountDetail()?.apiEnabled === true;

	readonly accountSearchQuery = signal('');
	readonly accountSearchResults = signal<AccountSearch[]>([]);
	readonly accountSearchLoading = signal(false);
	/** Недавние аккаунты (без текущего). */
	readonly recentAccounts = signal<AccountDetail[]>([]);

	ngOnInit(): void {
		this.refreshRecentAccounts();
	}

	private refreshRecentAccounts(): void {
		const all = this.recentService.getRecent();
		const currentId = this.accountStore.accountId();
		const filtered = currentId != null ? all.filter(a => a.id !== currentId) : all;
		this.recentAccounts.set(filtered);
	}

	onAccountSearch(): void {
		const query = this.accountSearchQuery().trim();
		if (!query) return;

		this.accountSearchLoading.set(true);
		this.accountSearchResults.set([]);

		firstValueFrom(
			this.apollo
				.watchQuery<{ accountSearch: AccountSearch[] }>({
					query: GET_ACCOUNT_SEARCH,
					variables: { query },
					fetchPolicy: 'network-only',
				})
				.valueChanges.pipe(map(res => res.data?.accountSearch ?? [])),
		)
			.then(results => this.accountSearchResults.set(results))
			.catch(() => this.accountSearchResults.set([]))
			.finally(() => this.accountSearchLoading.set(false));
	}

	async onSelectAccount(account: AccountSearch): Promise<void> {
		await this.accountStore.switchAccount(account.id);
		this.accountSearchQuery.set('');
		this.accountSearchResults.set([]);
		this.refreshRecentAccounts();
		this.closePopover.emit();
	}

	onSelectRecentAccount(detail: AccountDetail): void {
		this.accountStore.setAccountFromDetail(detail);
		this.accountSearchQuery.set('');
		this.accountSearchResults.set([]);
		this.refreshRecentAccounts();
		this.closePopover.emit();
	}

	async onSwitchToOwnAccount(): Promise<void> {
		const defaultId = this.authStore.defaultAccountId();
		if (defaultId == null) return;
		await this.accountStore.switchAccount(defaultId);
		this.closePopover.emit();
	}

	onSelectBasket(basket: BasketModel): void {
		this.basketStore.selectBasket(basket);
		this.closePopover.emit();
	}

	onLogout(): void {
		this.authStore.logout();
		this.closePopover.emit();
	}
}
