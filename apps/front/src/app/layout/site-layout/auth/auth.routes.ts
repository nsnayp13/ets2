import { Route } from '@angular/router';

export const siteLayoutAuthRoutes: Route[] = [
	{ path: '', redirectTo: 'sign-in', pathMatch: 'full' },
	{
		path: 'sign-in',
		loadComponent: () =>
			import('./sign-in/sign-in.component').then(m => m.SiteLayoutSignInComponent),
	},
	{ path: 'login', redirectTo: 'sign-in', pathMatch: 'full' },
	{
		path: 'forgot-password',
		loadComponent: () =>
			import('./forgot-password/forgot-password.component').then(
				m => m.SiteLayoutForgotPasswordComponent,
			),
	},
	{ path: 'reset-password', redirectTo: 'forgot-password', pathMatch: 'full' },
	{
		path: 'registration',
		loadComponent: () =>
			import('./registration/registration.component').then(
				m => m.SiteLayoutRegistrationComponent,
			),
	},
	{ path: 'sign-up', redirectTo: 'registration', pathMatch: 'full' },
	{ path: 'register', redirectTo: 'registration', pathMatch: 'full' },
	{ path: '**', redirectTo: 'sign-in' },
];
