import { Route } from '@angular/router';
import { LayoutComponent } from './shared/layouts/layout/layout.component';
import { FullLayoutsComponent } from './shared/layouts/full-layouts/full-layouts.component';
import { AuthGuard } from './core/guards/auth.guard';
import { NoAuthGuard } from './core/guards/no-auth.guard';

export const appRoutes: Route[] = [
	{ path: '', pathMatch: 'full', redirectTo: '' },
	{
		path: 'auth',
		canActivate: [NoAuthGuard],
		loadChildren: () => import('./pages/auth/auth.routes').then(m => m.authRoutes),
	},
	{
		path: '',
		component: LayoutComponent,
		canActivate: [AuthGuard],
		children: [
			{
				path: '',
				loadChildren: () => import('./pages/site/site.routes').then(m => m.siteRoutes),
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
