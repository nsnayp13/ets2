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
  {
    path: 'contacts',
    loadComponent: () =>
      import('./contacts/contacts.component').then(
        m => m.ContactsComponent,
      ),
    resolve: { brands: BrandsResolver },
  },
  {
    path: 'delivery',
    loadComponent: () =>
      import('./delivery/delivery.component').then(
        m => m.DeliveryComponent,
      ),
    resolve: { brands: BrandsResolver },
  },
  {
    path: 'provider',
    loadComponent: () =>
      import('./provider/provider.component').then(
        m => m.ProviderComponent,
      ),
    resolve: { brands: BrandsResolver },
  },
  {
    path: 'remont',
    loadComponent: () =>
      import('./remont/remont.component').then(
        m => m.RemontComponent,
      ),
    resolve: { brands: BrandsResolver },
  },
];
