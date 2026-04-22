import { Routes } from '@angular/router';
import { SiteLayoutComponent } from './site-layout';
import { AdminLayoutComponent } from './admin-layout';
import {
	componentRightGuard,
	optionalAuthGuard,
	redirectLegacyManagerDashboardToAdminGuard,
	requiredAuthGuard,
} from './guards';
import { ProductPageResolver } from './site-layout/pages/product-page/product.resolver';

/**
 * Роуты layout-архитектуры: SiteLayout (публичная зона), AdminLayout (админка + дашборд менеджера `admin/manager/dashboard/:userId`).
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
				path: 'product/:brand/:article',
				resolve: { product: ProductPageResolver },
				loadComponent: () =>
					import('./site-layout/pages/product-page/product-page.component').then(
						m => m.ProductPageComponent,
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
				path: 'warehouse',
				canActivate: [requiredAuthGuard()],
				loadComponent: () =>
					import('./site-layout/pages/warehouse-page/warehouse-page.component').then(
						m => m.WarehousePageComponent,
					),
			},
			{
				path: 'brands',
				loadComponent: () =>
					import('./site-layout/pages/brands-page/brands-page.component').then(
						m => m.BrandsPageComponent,
					),
			},
			{
				path: 'delivery',
				loadComponent: () =>
					import('./site-layout/pages/delivery-page/delivery-page.component').then(
						m => m.DeliveryPageComponent,
					),
			},
			{
				path: 'contacts',
				loadComponent: () =>
					import('./site-layout/pages/contacts-page/contacts-page.component').then(
						m => m.ContactsPageComponent,
					),
			},
			{
				path: 'partners',
				loadComponent: () =>
					import('./site-layout/pages/partners-page/partners-page.component').then(
						m => m.PartnersPageComponent,
					),
			},
			{
				path: 'remont',
				loadComponent: () =>
					import('./site-layout/pages/remont-page/remont-page.component').then(
						m => m.RemontPageComponent,
					),
			},
			{
				path: 'search',
				loadComponent: () =>
					import(
						'./site-layout/pages/search-result-page/search-result-page.component'
					).then(m => m.SearchResultPageComponent),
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
						path: 'api',
						loadComponent: () =>
							import('./site-layout/pages/api-doc-page/api-doc-page.component').then(
								m => m.ApiDocPageComponent,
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
			// ── Страницы из admin-layout ──
			{
				path: '',
				loadComponent: () =>
					import('./admin-layout/pages/admin-page/admin-page.component').then(
						m => m.AdminPageComponent,
					),
			},
			{
				path: 'kpi',
				canActivate: [componentRightGuard('statMonitorAccess')],
				loadComponent: () =>
					import('./admin-layout/pages/kpi-page/kpi-page.component').then(
						m => m.KpiPageComponent,
					),
			},
			{
				path: 'kpi-new',
				canActivate: [componentRightGuard('statMonitorAccess')],
				loadComponent: () =>
					import('./admin-layout/pages/kpi-new-page/kpi-new-page.component').then(
						m => m.KpiNewPageComponent,
					),
			},
			{
				path: 'manager/dashboard/:userId',
				canActivate: [componentRightGuard('statMonitorAccess')],
				loadComponent: () =>
					import(
						'./manager-layout/pages/manager-dashboard-page/manager-dashboard-page.component'
					).then(m => m.ManagerDashboardPageComponent),
			},
			{
				path: 'posts-gantt-demo',
				loadComponent: () =>
					import(
						'./admin-layout/pages/posts-gantt-demo/posts-gantt-demo-page.component'
					).then(m => m.PostsGanttDemoPageComponent),
			},
			{
				path: 'orders',
				canActivate: [componentRightGuard('clients')],
				loadComponent: () =>
					import(
						'./admin-layout/pages/admin-orders-page/admin-orders-page.component'
					).then(m => m.AdminOrdersPageComponent),
			},
			{
				path: 'clients-tables',
				canActivate: [componentRightGuard('clients')],
				loadComponent: () =>
					import(
						'./admin-layout/pages/clients-tables-page/clients-tables-page.component'
					).then(m => m.ClientsTablesPageComponent),
			},
			{
				path: 'task/new',
				loadComponent: () =>
					import('./admin-layout/pages/task-new-page/task-new-page.component').then(
						m => m.TaskNewPageComponent,
					),
			},
			{
				path: 'task/:id',
				loadComponent: () =>
					import('../components/admin/tasks/task-detail/task-detail.component').then(
						m => m.TaskDetailComponent,
					),
			},
			{
				path: 'loyalty/stat',
				canActivate: [componentRightGuard('souvenirReportAccess')],
				loadComponent: () =>
					import(
						'./admin-layout/pages/loyalty-stat-page/loyalty-stat-page.component'
					).then(m => m.LoyaltyStatPageComponent),
			},
			{
				path: 'loyalty/order',
				canActivate: [componentRightGuard('souvenirReportAccess')],
				loadComponent: () =>
					import(
						'./admin-layout/pages/loyalty-order-page/loyalty-order-page.component'
					).then(m => m.LoyaltyOrderPageComponent),
			},
			{
				path: 'loyalty/summary',
				canActivate: [componentRightGuard('bonus_loyalty_ozon_table')],
				loadComponent: () =>
					import(
						'./admin-layout/pages/loyalty-summary-page/loyalty-summary-page.component'
					).then(m => m.LoyaltySummaryPageComponent),
			},
			{
				path: 'loyalty/ozon-summary',
				canActivate: [componentRightGuard('bonus_loyalty_ozon_table')],
				loadComponent: () =>
					import(
						'./admin-layout/pages/ozon-summary-page/ozon-summary-page.component'
					).then(m => m.OzonSummaryPageComponent),
			},
			// ── Роуты перенесённые из pages/admin/admin.routes.ts ──
			{
				path: 'clients',
				canActivate: [componentRightGuard('clients')],
				loadComponent: () =>
					import('../pages/admin/clients/clients.component').then(
						m => m.ClientsComponent,
					),
			},
			{
				path: 'clients/:id',
				canActivate: [componentRightGuard('clients')],
				loadComponent: () =>
					import('../pages/admin/client-form-page/client-form-page.component').then(
						m => m.ClientFormPageComponent,
					),
			},
			{
				path: 'client/new',
				data: { hideAdminNav: true },
				loadComponent: () =>
					import('../pages/admin/client-create-page/client-create-page.component').then(
						m => m.ClientCreatePageComponent,
					),
			},
			{
				path: 'client/:id',
				data: { hideAdminNav: true },
				canActivate: [componentRightGuard('clients')],
				loadComponent: () =>
					import('../pages/admin/client-form-page/client-form-page.component').then(
						m => m.ClientFormPageComponent,
					),
			},
			{
				path: 'clients2',
				canActivate: [componentRightGuard('clients')],
				loadComponent: () =>
					import('../pages/admin/client-layout/client-layout.component').then(
						m => m.ClientLayoutComponent,
					),
			},
			{
				path: 'tasks',
				loadComponent: () =>
					import('../pages/admin/tasks-page/tasks-page.component').then(
						m => m.TasksPageComponent,
					),
			},
			{
				path: 'pricelists',
				canActivate: [componentRightGuard('pricelist_table_view')],
				loadComponent: () =>
					import('../pages/admin/pricelist-layout/pricelist-layout.component').then(
						m => m.PricelistLayoutComponent,
					),
			},
			{
				path: 'pricelists-autoload',
				canActivate: [componentRightGuard('pricelist_table_view')],
				loadComponent: () =>
					import(
						'../pages/admin/pricelist-autoload-page/pricelist-autoload-page.component'
					).then(m => m.PricelistAutoloadPageComponent),
			},
			{
				path: 'pricelists/:id',
				data: { hideAdminNav: true },
				loadComponent: () =>
					import('../pages/admin/pricelist-form-page/pricelist-form-page.component').then(
						m => m.PricelistFormPageComponent,
					),
			},
			{
				path: 'price-downloads-list',
				canActivate: [componentRightGuard('pricelist_upload_table')],
				loadComponent: () =>
					import(
						'../pages/admin/price-downloads-list-page/price-downloads-list-page.component'
					).then(m => m.PriceDownloadsListPageComponent),
			},
			{
				path: 'offer-request',
				loadComponent: () =>
					import('../pages/admin/offer-request/offer-request.component').then(
						m => m.OfferRequestComponent,
					),
			},
			{
				path: 'business-activity',
				loadComponent: () =>
					import('../pages/admin/business-activity/business-activity.component').then(
						m => m.BusinessActivityComponent,
					),
			},
			{
				path: 'user-ext',
				loadComponent: () =>
					import('../pages/admin/user-ext/user-ext.component').then(
						m => m.UserExtComponent,
					),
			},
			{
				path: 'users',
				canActivate: [componentRightGuard('admin_users')],
				loadComponent: () =>
					import('../pages/admin/user-layout/user-layout.component').then(
						m => m.UserLayoutComponent,
					),
			},
			{
				path: 'dashboard',
				loadComponent: () =>
					import('../pages/admin/dashboard/dashboard.component').then(
						m => m.DashboardComponent,
					),
			},
			{
				path: 'procenki',
				loadComponent: () =>
					import('../pages/admin/procenki-list/procenki-list.component').then(
						m => m.ProcenkiListComponent,
					),
			},
			{
				path: 'procenki/:id',
				loadComponent: () =>
					import('../pages/admin/procenki/procenki.component').then(
						m => m.ProcenkiComponent,
					),
			},
			{
				path: 'delivery-timeframes',
				canActivate: [componentRightGuard('partner_map')],
				loadComponent: () =>
					import('../pages/admin/delivery-timeframes/delivery-timeframes.component').then(
						m => m.DeliveryTimeframesComponent,
					),
			},
			{
				path: 'partner-period-map',
				canActivate: [componentRightGuard('partner_map')],
				loadComponent: () =>
					import('../pages/admin/partner-period-map/partner-period-map.component').then(
						m => m.PartnerPeriodMapComponent,
					),
			},
			{
				path: 'ora-product-moves',
				canActivate: [componentRightGuard('partner_map')],
				loadComponent: () =>
					import(
						'./admin-layout/pages/ora-product-moves-page/ora-product-moves-page.component'
					).then(m => m.OraProductMovesPageComponent),
			},
			{
				path: 'offer-stock',
				canActivate: [componentRightGuard('offer-stock')],
				loadComponent: () =>
					import('../pages/admin/offer-stock-page/offer-stock-page.component').then(
						m => m.OfferStockPageComponent,
					),
			},
			{
				path: 'rights',
				canActivate: [componentRightGuard('rightsAccess')],
				loadComponent: () =>
					import('../pages/admin/rights-page/rights-page.component').then(
						m => m.RightsPageComponent,
					),
			},
			{
				path: 'refund-brand-responsibles',
				canActivate: [componentRightGuard('refundResponsibleAccess')],
				loadComponent: () =>
					import(
						'../pages/admin/refund-brand-responsibles-page/refund-brand-responsibles-page.component'
					).then(m => m.RefundBrandResponsiblesPageComponent),
			},
			{
				path: 'refund-requests',
				canActivate: [componentRightGuard('refund_manage')],
				children: [
					{
						path: '',
						loadComponent: () =>
							import(
								'./admin-layout/pages/refund-requests-page/refund-requests-page.component'
							).then(m => m.RefundRequestsPageComponent),
					},
					{
						path: ':uuid',
						loadComponent: () =>
							import(
								'./admin-layout/pages/admin-refund-detail-page/admin-refund-detail-page.component'
							).then(m => m.AdminRefundDetailPageComponent),
					},
				],
			},
			{
				path: 'refund-kanban',
				canActivate: [componentRightGuard('refund_manage')],
				loadComponent: () =>
					import(
						'./admin-layout/pages/refund-requests-kanban-page/refund-requests-kanban-page.component'
					).then(m => m.RefundRequestsKanbanPageComponent),
			},
			{
				path: 'calls',
				canActivate: [componentRightGuard('manager_calls')],
				loadComponent: () =>
					import('./admin-layout/pages/calls-page/calls-page.component').then(
						m => m.CallsPageComponent,
					),
			},
			{
				path: 'realizations',
				canActivate: [componentRightGuard('admin_realizations')],
				loadComponent: () =>
					import(
						'./admin-layout/pages/realizations-page/realizations-page.component'
					).then(m => m.RealizationsPageComponent),
			},
			{
				path: 'promotions',
				data: { hideAdminNav: true },
				loadComponent: () =>
					import('../pages/admin/promotions-layout/promotions-layout.component').then(
						m => m.PromotionsLayoutComponent,
					),
			},
		],
	},
	// ── Старый URL менеджерского дашборда: редирект в admin (там же страница, клиентский SSR) ──
	{
		path: 'manager/dashboard/:userId',
		pathMatch: 'full',
		canActivate: [
			requiredAuthGuard({ role: 'MANAGER' }),
			componentRightGuard('statMonitorAccess'),
			redirectLegacyManagerDashboardToAdminGuard,
		],
		loadComponent: () =>
			import(
				'./manager-layout/pages/manager-dashboard-page/manager-dashboard-page.component'
			).then(m => m.ManagerDashboardPageComponent),
	},
	// ── Auth: авторизация, регистрация, восстановление пароля ──
	{
		path: 'auth',
		children: [
			{ path: '', redirectTo: 'sign-in', pathMatch: 'full' },
			{
				path: 'sign-in',
				loadComponent: () =>
					import('./site-layout/auth/sign-in/sign-in.component').then(
						m => m.SiteLayoutSignInComponent,
					),
			},
			{ path: 'login', redirectTo: 'sign-in', pathMatch: 'full' },
			{
				path: 'forgot-password',
				loadComponent: () =>
					import('./site-layout/auth/forgot-password/forgot-password.component').then(
						m => m.SiteLayoutForgotPasswordComponent,
					),
			},
			{ path: 'reset-password', redirectTo: 'forgot-password', pathMatch: 'full' },
			{
				path: 'registration',
				loadComponent: () =>
					import('./site-layout/auth/registration/registration.component').then(
						m => m.SiteLayoutRegistrationComponent,
					),
			},
			{ path: 'sign-up', redirectTo: 'registration', pathMatch: 'full' },
			{ path: 'register', redirectTo: 'registration', pathMatch: 'full' },
			{ path: '**', redirectTo: 'sign-in' },
		],
	},
];
