import { Component } from '@angular/core';

/**
 * Main Page (публичная).
 *
 * - Авторизация опциональна
 * - Контент НЕ зависит от account и корзины
 * - Использует Header (через SiteLayout)
 */
@Component({
  selector: 'app-main-page',
  standalone: true,
  template: `
    <div class="main-page">
      <h1>Main Page</h1>
      <p>Публичная страница. Авторизация не требуется.</p>
      <p>Контент не зависит от account и корзины.</p>
    </div>
  `,
  styles: [
    `
      .main-page {
        max-width: 960px;
        margin: 0 auto;
      }
    `,
  ],
})
export class MainPageComponent {}
