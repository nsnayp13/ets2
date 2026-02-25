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
				path: 'profile',
				canActivate: [requiredAuthGuard()],
				children: [
					{
						path: 'orders',
						loadComponent: () =>
							import('./site-layout/pages/orders-page/orders-page.component').then(
								m => m.OrdersPageComponent,
							),
					},
					{
						path: 'baskets',
						loadComponent: () =>
							import('./site-layout/pages/baskets-page/baskets-page.component').then(
								m => m.BasketsPageComponent,
							),
					},
					{
						path: 'settlements',
						loadComponent: () =>
							import(
								'./site-layout/pages/settlements-page/settlements-page.component'
							).then(m => m.SettlementsPageComponent),
					},
					{
						path: 'refunds/new',
						loadComponent: () =>
							import(
								'./site-layout/pages/create-refund-page/create-refund-page.component'
							).then(m => m.CreateRefundPageComponent),
					},
					{
						path: 'refunds',
						loadComponent: () =>
							import('./site-layout/pages/refunds-page/refunds-page.component').then(
								m => m.RefundsPageComponent,
							),
					},
					{
						path: 'refunds/:key',
						loadComponent: () =>
							import(
								'./site-layout/pages/refund-detail-page/refund-detail-page.component'
							).then(m => m.RefundDetailPageComponent),
					},
				],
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
			{
				path: 'clients-tables',
				loadComponent: () =>
					import(
						'./admin-layout/pages/clients-tables-page/clients-tables-page.component'
					).then(m => m.ClientsTablesPageComponent),
			},
			{
				path: 'task/new',
				loadComponent: () =>
					import(
						'./admin-layout/pages/task-new-page/task-new-page.component'
					).then(m => m.TaskNewPageComponent),
			},
			{
				path: 'task/:id',
				loadComponent: () =>
					import(
						'../components/admin/tasks/task-detail/task-detail.component'
					).then(m => m.TaskDetailComponent),
			},
		],
	},
];
