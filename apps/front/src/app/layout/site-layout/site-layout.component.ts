import { Component, OnInit, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { AccountStore, BasketStore } from './stores';
import { AccountPersistenceService } from './services';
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
  providers: [AccountStore, BasketStore, AccountPersistenceService],
  template: `
    <div class="site-layout">
      <app-header />
      <main class="site-layout__content">
        <router-outlet />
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
        padding: 24px;
      }
    `,
  ],
})
export class SiteLayoutComponent implements OnInit {
  private readonly authStore = inject(AuthStore);
  private readonly accountStore = inject(AccountStore);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  async ngOnInit(): Promise<void> {
    // На сервере (SSR) не инициализируем — нет localStorage, нет смысла
    if (!this.isBrowser) return;

    // init() идемпотентен — если guard уже вызвал, вернёт готовый промис
    console.log('[NEW] SiteLayout.ngOnInit() — ensuring auth init...');
    await this.authStore.init();

    console.log('[NEW] SiteLayout.ngOnInit() — starting account init...');
    await this.accountStore.init();

    console.log('[NEW] SiteLayout.ngOnInit() — all done');
  }
}
