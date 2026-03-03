import { Route } from '@angular/router';
import { LayoutComponent } from './shared/layouts/layout/layout.component';
import { EmptyLayoutComponent } from './shared/layouts/empty-layout/empty-layout.component';
import { AuthGuard } from './core/guards/auth.guard';
import { NoAuthGuard } from './core/guards/no-auth.guard';
import { ProductResolver } from './pages/site/product-page/product.resolver';

export const appRoutes: Route[] = [
	// {
	// 	path: 'warehouse',
	// 	redirectTo: 'layout/warehouse',
	// 	pathMatch: 'full',
	// },
	{
		path: 'layout',
		loadChildren: () => import('./layout/layout.routes').then(m => m.layoutRoutes),
	},

	{
		path: 'auth',
		canActivate: [NoAuthGuard],
		loadChildren: () => import('./pages/auth/auth.routes').then(m => m.authRoutes),
	},
	{
		path: '',
		redirectTo:'/layout/main',
		pathMatch:'full'
		// component: LayoutComponent,
		// // Главная страница без guard - доступна всем
		// children: [
		// 	{
		// 		path: '',
		// 		loadChildren: () => import('./pages/site/site.routes').then(m => m.siteRoutes),
		// 	},
		// ],
	},
	// {
	// 	path: 'product/:brand/:article',
	// 	component: LayoutComponent,
	// 	resolve: {
	// 		product: ProductResolver,
	// 	},
	// 	children: [
	// 		{
	// 			path: '',
	// 			loadComponent: () =>
	// 				import('./pages/site/product-page/product-page.component').then(
	// 					m => m.ProductPageComponent,
	// 				),
	// 		},
	// 	],
	// },
	// {
	// 	path: '',
	// 	component: EmptyLayoutComponent,
	// 	canActivate: [AuthGuard],
	// 	children: [
	// 		{
	// 			path: 'admin/pricelists/:id',
	// 			loadComponent: () =>
	// 				import('./pages/admin/pricelist-form-page/pricelist-form-page.component').then(
	// 					m => m.PricelistFormPageComponent,
	// 				),
	// 		},
	// 		{
	// 			path: 'admin/client/new',
	// 			loadComponent: () =>
	// 				import('./pages/admin/client-create-page/client-create-page.component').then(
	// 					m => m.ClientCreatePageComponent,
	// 				),
	// 		},
	// 		{
	// 			path: 'admin/client/:id',
	// 			loadComponent: () =>
	// 				import('./pages/admin/client-form-page/client-form-page.component').then(
	// 					m => m.ClientFormPageComponent,
	// 				),
	// 		},
	// 		{
	// 			path: 'admin/account-lead/:id',
	// 			loadComponent: () =>
	// 				import('./pages/admin/account-lead-page/account-lead-page.component').then(
	// 					m => m.AccountLeadPageComponent,
	// 				),
	// 		},
	// 		{
	// 			path: 'admin/promotions',
	// 			loadComponent: () =>
	// 				import('./pages/admin/promotions-layout/promotions-layout.component').then(
	// 					m => m.PromotionsLayoutComponent,
	// 				),
	// 		},
	// 	],
	// },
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
