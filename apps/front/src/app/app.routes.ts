import { Route } from '@angular/router';
import { LayoutComponent } from '@app/shared/layouts/layout/layout.component';
import { AuthGuard } from '@app/core/guards/auth.guard';
import { FullLayoutsComponent } from '@app/shared/layouts/full-layouts/full-layouts.component';

export const appRoutes: Route[] = [
	{ path: '', pathMatch: 'full', redirectTo: '' },
	{
		path: 'auth',
		loadChildren: () => import('./pages/auth/auth.routes').then(m => m.authRoutes),
	},
	{
		path: '',
		component: LayoutComponent,
		canActivate: [AuthGuard],
		children: [
			{
				path: '',
				loadComponent: () =>
					import('./components/start/start.component').then(m => m.StartComponent),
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
