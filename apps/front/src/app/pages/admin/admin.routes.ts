import { Route } from '@angular/router';

export const adminRoutes: Route[] = [
	{
		path: 'clients',
		loadComponent: () => import('./clients/clients.component').then(m => m.ClientsComponent),
	},
];
