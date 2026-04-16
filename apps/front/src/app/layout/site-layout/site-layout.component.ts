import { Component, DestroyRef, OnInit, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import {
	ActivatedRouteSnapshot,
	NavigationEnd,
	Router,
	RouterOutlet,
} from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { AccountStore, BasketStore, LoyaltyStore, CitySignalStore } from './stores';
import {
	AccountHashRoutingService,
	AccountPersistenceService,
	AccountRecentService,
	AccountSubscriptionService,
} from './services';
import {
	HeaderComponent,
	WebsocketConnectionStripComponent,
	SiteFooterComponent,
} from './components';
import { CityModalComponent } from '../../shared/components/city-modal/city-modal.component';

function getLeafRoute(route: ActivatedRouteSnapshot): ActivatedRouteSnapshot {
	let current = route;
	while (current.firstChild) {
		current = current.firstChild;
	}
	return current;
}

/**
 * SiteLayout — layout-компонент публичной зоны.
 *
 * Используется для:
 * - Main Page
 * - Offer Page
 *
 * Содержит:
 * - `<app-header>`
 * - `<router-outlet>`
 *
 * На этом уровне создаются:
 * - AccountStore
 * - BasketStore
 * - AccountPersistenceService
 *
 * SiteLayout = контекст публичной пользовательской сессии.
 * Auth инициализируется в optionalAuthGuard на корне layout. Здесь — только Account, корзины и подписки (браузер).
 */
@Component({
	selector: 'ets-site-layout',
	standalone: true,
	imports: [
		RouterOutlet,
		HeaderComponent,
		CityModalComponent,
		WebsocketConnectionStripComponent,
		SiteFooterComponent,
	],
	providers: [
		AccountStore,
		BasketStore,
		LoyaltyStore,
		AccountPersistenceService,
		AccountRecentService,
		AccountSubscriptionService,
		AccountHashRoutingService,
	],
	template: `
		<div class="site-layout">
			<ets-city-modal />
			@if (showSiteChrome()) {
				<ets-header />
			}
			<main
				class="site-layout__content pt-14 px-0 py-0 md:px-6 md:py-0 {{ showSiteChrome() ? 'mt-[73px]' : 'mt-0' }}"
			>
				<div class="max-w-7xl mx-auto flex flex-col w-full">
					<!-- <img
						class="w-full rounded-xl"
						src="https://siteapi.etsgroup.ru/media/images/site/%D0%91%D0%B0%D0%BD%D0%B5%D1%80_%D0%B1%D0%BE%D0%BD%D1%83%D1%81%D0%BD%D0%B0%D1%8F%2030.jpg"
						alt=""
					/> -->
					<router-outlet />
				</div>
			</main>
			<ets-websocket-connection-strip />
			@if (showSiteChrome()) {
				<ets-site-footer />
			}
		</div>
	`,
	styles: [
		`
			.site-layout {
				display: flex;
				flex-direction: column;
				min-height: 100vh;
				overflow-x: hidden;
			}

			.site-layout__content {
				flex: 1;
			}
		`,
	],
})
export class SiteLayoutComponent implements OnInit {
	private readonly router = inject(Router);
	private readonly destroyRef = inject(DestroyRef);
	private readonly accountStore = inject(AccountStore);
	private readonly accountSubscription = inject(AccountSubscriptionService);
	private readonly accountHashRouting = inject(AccountHashRoutingService);
	private readonly cityStore = inject(CitySignalStore);
	private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
	readonly showSiteChrome = signal(true);

	async ngOnInit(): Promise<void> {
		this.updateShowSiteChrome();
		this.router.events
			.pipe(
				filter((event): event is NavigationEnd => event instanceof NavigationEnd),
				takeUntilDestroyed(this.destroyRef),
			)
			.subscribe(() => this.updateShowSiteChrome());

		// На сервере (SSR) не инициализируем — нет localStorage, нет смысла
		if (!this.isBrowser) return;

		// Auth уже инициализирован в optionalAuthGuard на корне layout. Здесь только account и подписки.
		await this.accountStore.init();

		// Подключаем WS и подписки явно после init — effect мог отработать с null до init
		this.accountSubscription.connectIfReady();

		// Определение города (браузер → IP) и загрузка списка подразделений для плашки
		void this.cityStore.loadAndDetect();
	}

	private updateShowSiteChrome(): void {
		const leaf = getLeafRoute(this.router.routerState.snapshot.root);
		const isHeadless = leaf.queryParams['headless'] === 'true';
		this.showSiteChrome.set(!isHeadless);
	}
}
