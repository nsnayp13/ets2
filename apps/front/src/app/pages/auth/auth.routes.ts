import { Route } from '@angular/router';

export const authRoutes: Route[] = [
	{
		path: '',
		redirectTo: 'sign-in',
		pathMatch: 'full',
	},
	{
		path: 'sign-in',
		loadComponent: () => import('./sign-in/sign-in.component').then(m => m.SignInComponent),
	},
	{
		path: 'login',
		redirectTo: 'sign-in',
		pathMatch: 'full',
	},
	{
		path: 'forgot-password',
		loadComponent: () =>
			import('./forgot-password/forgot-password.component').then(
				m => m.ForgotPasswordComponent,
			),
	},
	{
		path: 'reset-password',
		redirectTo: 'forgot-password',
		pathMatch: 'full',
	},
	{
		path: 'registration',
		loadComponent: () =>
			import('./registration/registration.component').then(m => m.RegistrationComponent),
	},
	{
		path: 'sign-up',
		redirectTo: 'registration',
		pathMatch: 'full',
	},
	{
		path: 'register',
		redirectTo: 'registration',
		pathMatch: 'full',
	},
	{
		path: '**',
		redirectTo: 'sign-in',
	},
];
