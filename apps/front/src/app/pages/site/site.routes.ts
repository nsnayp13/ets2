import { Route } from '@angular/router';
import { BrandsResolver } from '@app/pages/site/brands/brands.resolver';


export const siteRoutes: Route[] = [
	{
		path: '',
		loadComponent: () => import('./start/start.component').then(m => m.StartComponent),
	},
	{
		path: 'brands',
		loadComponent: () =>
			import('./brands/brands.component').then(
				m => m.BrandsComponent,
			),
      resolve: { brands: BrandsResolver },
	},
];
