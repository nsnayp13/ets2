import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

/**
 * AdminLayout — layout-компонент для админки.
 *
 * Используется для:
 * - всех admin страниц
 *
 * Содержит:
 * - `<router-outlet>`
 *
 * НЕ содержит:
 * - Header
 * - AccountStore
 * - BasketStore
 *
 * Admin полностью изолирован от публичной части.
 * Зависит только от AuthStore (root singleton).
 */
@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [RouterOutlet],
  template: `
    <div class="admin-layout">
      <router-outlet />
    </div>
  `,
  styles: [
    `
      .admin-layout {
        display: flex;
        flex-direction: column;
        min-height: 100vh;
      }
    `,
  ],
})
export class AdminLayoutComponent {}
