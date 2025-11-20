import { Route } from '@angular/router';
import { LayoutComponent } from './shared/layouts/layout/layout.component';
import { FullLayoutsComponent } from './shared/layouts/full-layouts/full-layouts.component';
import { AuthGuard } from './core/guards/auth.guard';
import { NoAuthGuard } from './core/guards/no-auth.guard';
import { ProductResolver } from './pages/site/product-page/product.resolver';

export const appRoutes: Route[] = [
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
		component: FullLayoutsComponent,
		// canActivate: [AuthGuard],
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
