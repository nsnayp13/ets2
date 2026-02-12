import { Component } from '@angular/core';

/**
 * Admin Page (админка).
 *
 * - Требует валидный Auth
 * - Не использует Header
 * - Не использует Account и Basket
 * - Изолирована от публичной части (AdminLayout)
 */
@Component({
  selector: 'app-admin-page',
  standalone: true,
  template: `
    <div class="admin-page">
      <h1>Admin Page</h1>
      <p>Административная панель. Изолирована от публичной зоны.</p>
      <p>Не использует Account и Basket.</p>
    </div>
  `,
  styles: [
    `
      .admin-page {
        max-width: 960px;
        margin: 0 auto;
        padding: 24px;
      }
    `,
  ],
})
export class AdminPageComponent {}
