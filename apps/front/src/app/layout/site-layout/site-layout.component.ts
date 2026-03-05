import { Component, OnInit, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { RouterOutlet } from '@angular/router';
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
			<ets-header />
			<main class="site-layout__content pt-14 px-0 py-0 md:px-6 md:py-0  pt-[57px]" style="background: url(/assets/images/main/6.png);
    background-size: contain;
    background-position: top;
    background-repeat: no-repeat;">
				<div class="max-w-7xl mx-auto flex flex-col w-full gap-4">
					<!-- <img
						class="w-full"
						src="https://siteapi.etsgroup.ru/media/images/site/%D0%91%D0%B0%D0%BD%D0%B5%D1%80_%D0%B1%D0%BE%D0%BD%D1%83%D1%81%D0%BD%D0%B0%D1%8F%2030.jpg"
						alt=""
					/> -->
					<router-outlet />
				</div>
			</main>
			<ets-websocket-connection-strip />
			<ets-site-footer />
		</div>
	`,
	styles: [
		`
			.site-layout {
				display: flex;
				flex-direction: column;
				min-height: 100vh;
			}

			.site-layout__content {
				flex: 1;
			}
		`,
	],
})
export class SiteLayoutComponent implements OnInit {
	private readonly accountStore = inject(AccountStore);
	private readonly accountSubscription = inject(AccountSubscriptionService);
	private readonly accountHashRouting = inject(AccountHashRoutingService);
	private readonly cityStore = inject(CitySignalStore);
	private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

	async ngOnInit(): Promise<void> {
		// На сервере (SSR) не инициализируем — нет localStorage, нет смысла
		if (!this.isBrowser) return;

		// Auth уже инициализирован в optionalAuthGuard на корне layout. Здесь только account и подписки.
		await this.accountStore.init();

		// Подключаем WS и подписки явно после init — effect мог отработать с null до init
		this.accountSubscription.connectIfReady();

		// Определение города (браузер → IP) и загрузка списка подразделений для плашки
		void this.cityStore.loadAndDetect();
	}
}
