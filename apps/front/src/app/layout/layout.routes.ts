import { Routes } from '@angular/router';
import { SiteLayoutComponent } from './site-layout';
import { AdminLayoutComponent } from './admin-layout';
import { optionalAuthGuard, requiredAuthGuard } from './guards';

/**
 * Роуты layout-архитектуры: SiteLayout (публичная зона) и AdminLayout (админка).
 * Подключаются в app.routes под path: 'layout'.
 */
export const layoutRoutes: Routes = [
	// ── SiteLayout: один экземпляр для всех публичных страниц ─
	{
		path: '',
		component: SiteLayoutComponent,
		canActivate: [optionalAuthGuard],
		children: [
			{
				path: 'main',
				loadComponent: () =>
					import('./site-layout/pages/main-page/main-page.component').then(
						m => m.MainPageComponent,
					),
			},
			{
				path: 'offers/:brand/:article',
				canActivate: [requiredAuthGuard()],
				loadComponent: () =>
					import('./site-layout/pages/offer-page/offer-page.component').then(
						m => m.OfferPageComponent,
					),
			},
			{
				path: 'baskets',
				canActivate: [requiredAuthGuard()],
				loadComponent: () =>
					import('./site-layout/pages/baskets-page/baskets-page.component').then(
						m => m.BasketsPageComponent,
					),
			},
			{
				path: 'settlements',
				canActivate: [requiredAuthGuard()],
				loadComponent: () =>
					import('./site-layout/pages/settlements-page/settlements-page.component').then(
						m => m.SettlementsPageComponent,
					),
			},
			{
				path: 'orders',
				canActivate: [requiredAuthGuard()],
				loadComponent: () =>
					import('./site-layout/pages/orders-page/orders-page.component').then(
						m => m.OrdersPageComponent,
					),
			},
		],
	},
	// ── AdminLayout ──────────────────────────────────────
	{
		path: 'admin',
		component: AdminLayoutComponent,
		canActivate: [requiredAuthGuard({ role: 'MANAGER' })],
		children: [
			{
				path: '',
				loadComponent: () =>
					import('./admin-layout/pages/admin-page/admin-page.component').then(
						m => m.AdminPageComponent,
					),
			},
			{
				path: 'kpi',
				loadComponent: () =>
					import('./admin-layout/pages/kpi-page/kpi-page.component').then(
						m => m.KpiPageComponent,
					),
			},
		],
	},
];
