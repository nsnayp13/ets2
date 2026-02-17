import { Route } from '@angular/router';
import { LayoutComponent } from './shared/layouts/layout/layout.component';
import { FullLayoutsComponent } from './shared/layouts/full-layouts/full-layouts.component';
import { EmptyLayoutComponent } from './shared/layouts/empty-layout/empty-layout.component';
import { AuthGuard } from './core/guards/auth.guard';
import { NoAuthGuard } from './core/guards/no-auth.guard';
import { ProductResolver } from './pages/site/product-page/product.resolver';
import { SiteLayoutComponent } from './layout/site-layout';
import { AdminLayoutComponent } from './layout/admin-layout';
import { requiredAuthGuard } from './layout/guards';

export const appRoutes: Route[] = [
	// ── SiteLayout: один экземпляр для всех публичных страниц ─
	{
		path: 'layout',
		component: SiteLayoutComponent,
		children: [
			{
				path: 'main',
				loadComponent: () =>
					import('./layout/site-layout/pages/main-page/main-page.component').then(
						m => m.MainPageComponent,
					),
			},
			{
				path: 'offers/:brand/:article',
				canActivate: [requiredAuthGuard],
				loadComponent: () =>
					import('./layout/site-layout/pages/offer-page/offer-page.component').then(
						m => m.OfferPageComponent,
					),
			},
			{
				path: 'baskets',
				canActivate: [requiredAuthGuard],
				loadComponent: () =>
					import('./layout/site-layout/pages/baskets-page/baskets-page.component').then(
						m => m.BasketsPageComponent,
					),
			},
			{
				path: 'settlements',
				canActivate: [requiredAuthGuard],
				loadComponent: () =>
					import('./layout/site-layout/pages/settlements-page/settlements-page.component').then(
						m => m.SettlementsPageComponent,
					),
			},
			{
				path: 'orders',
				canActivate: [requiredAuthGuard],
				loadComponent: () =>
					import('./layout/site-layout/pages/orders-page/orders-page.component').then(
						m => m.OrdersPageComponent,
					),
			},
		],
	},
	// ── AdminLayout ──────────────────────────────────────
	{
		path: 'layout/admin',
		component: AdminLayoutComponent,
		canActivate: [requiredAuthGuard],
		children: [
			{
				path: '',
				loadComponent: () =>
					import('./layout/admin-layout/pages/admin-page/admin-page.component').then(
						m => m.AdminPageComponent,
					),
			},
		],
	},
	{
		path: 'auth',
		canActivate: [NoAuthGuard],
		loadChildren: () => import('./pages/auth/auth.routes').then(m => m.authRoutes),
	},
	{
		path: '',
		component: LayoutComponent,
		// Главная страница без guard - доступна всем
		children: [
			{
				path: '',
				loadChildren: () => import('./pages/site/site.routes').then(m => m.siteRoutes),
			},
		],
	},
	{
		path: 'product/:brand/:article',
		component: LayoutComponent,
		resolve: {
			product: ProductResolver,
		},
		children: [
			{
				path: '',
				loadComponent: () =>
					import('./pages/site/product-page/product-page.component').then(
						m => m.ProductPageComponent,
					),
			},
		],
	},
	{
		path: '',
		component: EmptyLayoutComponent,
		canActivate: [AuthGuard],
		children: [
			{
				path: 'admin/pricelists/:id',
				loadComponent: () =>
					import('./pages/admin/pricelist-form-page/pricelist-form-page.component').then(
						m => m.PricelistFormPageComponent,
					),
			},
			{
				path: 'admin/client/new',
				loadComponent: () =>
					import('./pages/admin/client-create-page/client-create-page.component').then(
						m => m.ClientCreatePageComponent,
					),
			},
			{
				path: 'admin/client/:id',
				loadComponent: () =>
					import('./pages/admin/client-form-page/client-form-page.component').then(
						m => m.ClientFormPageComponent,
					),
			},
			{
				path: 'admin/account-lead/:id',
				loadComponent: () =>
					import('./pages/admin/account-lead-page/account-lead-page.component').then(
						m => m.AccountLeadPageComponent,
					),
			},
			{
				path: 'admin/promotions',
				loadComponent: () =>
					import('./pages/admin/promotions-layout/promotions-layout.component').then(
						m => m.PromotionsLayoutComponent,
					),
			},
		],
	},
	{
		path: '',
		component: FullLayoutsComponent,
		canActivate: [AuthGuard],
		children: [
			{
				path: 'admin',
				loadChildren: () => import('./pages/admin/admin.routes').then(m => m.adminRoutes),
			},
		],
	},
	{
		path: '',
		component: LayoutComponent,
		canActivate: [AuthGuard],
		children: [
			{
				path: 'not-permission',
				loadComponent: () =>
					import('./pages/not-permission-page/not-permission-page.component').then(
						m => m.NotPermissionPageComponent,
					),
			},
		],
	},
	{ path: '**', redirectTo: '' },
];
