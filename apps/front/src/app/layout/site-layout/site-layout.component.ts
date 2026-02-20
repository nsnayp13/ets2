import { Component, OnInit, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { AccountStore, BasketStore } from './stores';
import {
  AccountHashRoutingService,
  AccountPersistenceService,
  AccountRecentService,
  AccountSubscriptionService,
} from './services';
import { HeaderComponent } from './components';
import { AuthStore } from '../stores';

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
 * Инициализация Auth и Account происходит только в браузере (не на SSR).
 */
@Component({
  selector: 'app-site-layout',
  standalone: true,
  imports: [RouterOutlet, HeaderComponent],
  providers: [
    AccountStore,
    BasketStore,
    AccountPersistenceService,
    AccountRecentService,
    AccountSubscriptionService,
    AccountHashRoutingService,
  ],
  template: `
    <div class="site-layout ">
      <app-header />   
      <main class="site-layout__content pt-14 px-0 py-0 md:px-6 md:py-0  mt-[73px]">
      <div class="max-w-7xl mx-auto flex flex-col w-full gap-4">
        <img class="w-full" src="https://siteapi.etsgroup.ru/media/images/site/%D0%91%D0%B0%D0%BD%D0%B5%D1%80_%D0%B1%D0%BE%D0%BD%D1%83%D1%81%D0%BD%D0%B0%D1%8F%2030.jpg" alt="" />
        <router-outlet />
      </div>
      </main>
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
  private readonly authStore = inject(AuthStore);
  private readonly accountStore = inject(AccountStore);
  private readonly accountSubscription = inject(AccountSubscriptionService);
  private readonly accountHashRouting = inject(AccountHashRoutingService);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  async ngOnInit(): Promise<void> {
    // На сервере (SSR) не инициализируем — нет localStorage, нет смысла
    if (!this.isBrowser) return;

    // init() идемпотентен — если guard уже вызвал, вернёт готовый промис
    console.log('[NEW] SiteLayout.ngOnInit() — ensuring auth init...');
    await this.authStore.init();

    console.log('[NEW] SiteLayout.ngOnInit() — starting account init...');
    await this.accountStore.init();

    // Подключаем WS и подписки явно после init — effect мог отработать с null до init
    this.accountSubscription.connectIfReady();

    console.log('[NEW] SiteLayout.ngOnInit() — all done');
  }
}
