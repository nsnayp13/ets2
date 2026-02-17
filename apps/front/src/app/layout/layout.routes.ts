import { Routes } from '@angular/router';
import { SiteLayoutComponent } from './site-layout';
import { AdminLayoutComponent } from './admin-layout';
import { requiredAuthGuard } from './guards';

/**
 * Пример конфигурации роутов на основе layout-архитектуры.
 *
 * App
 * ├── SiteLayout (публичная зона)
 * │   ├── MainPage (публичная, авторизация опциональна)
 * │   └── OfferPage (требует Auth)
 * │
 * └── AdminLayout (админка, требует Auth)
 *     └── AdminPages
 *
 * Данный файл — шаблон. Реальные lazy-загрузки страниц
 * подставляются из соответствующих feature-модулей.
 */
export const layoutRoutes: Routes = [
  // ── Публичная зона (SiteLayout) ────────────────────────
  {
    path: '',
    component: SiteLayoutComponent,
    children: [
      // Main Page — авторизация НЕ требуется
      {
        path: '',
        loadComponent: () =>
          import('./site-layout/pages/main-page/main-page.component').then((m) => m.MainPageComponent),
      },
      // Offer Page — требует Auth
      {
        path: 'offers',
        canActivate: [requiredAuthGuard],
        loadComponent: () =>
          import('./site-layout/pages/offer-page/offer-page.component').then((m) => m.OfferPageComponent),
      },
    ],
  },

  // ── Админка (AdminLayout) ──────────────────────────────
  {
    path: 'admin',
    component: AdminLayoutComponent,
    canActivate: [requiredAuthGuard],
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./admin-layout/pages/admin-page/admin-page.component').then((m) => m.AdminPageComponent),
      },
    ],
  },
];
