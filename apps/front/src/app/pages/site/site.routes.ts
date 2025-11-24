import { Route } from '@angular/router';
import { BrandsResolver } from './brands/brands.resolver';
import { AuthGuard } from '../../core/guards/auth.guard';
import { StartResolver } from './start/start.resolver';

export const siteRoutes: Route[] = [
	{
		path: '',
		loadComponent: () => import('./start/start.component').then(m => m.StartComponent),
		resolve: { contacts: StartResolver },
	},
	{
		path: 'sandbox',
		loadComponent: () =>
			import('./sandbox-page/sandbox-page.component').then(m => m.SandboxPageComponent),
		resolve: { brands: BrandsResolver },
	},
	{
		path: 'brands',
		loadComponent: () => import('./brands/brands.component').then(m => m.BrandsComponent),
		resolve: { brands: BrandsResolver },
	},
	{
		path: 'contacts',
		loadComponent: () => import('./contacts/contacts.component').then(m => m.ContactsComponent),
		resolve: { brands: BrandsResolver },
	},
	{
		path: 'delivery',
		loadComponent: () => import('./delivery/delivery.component').then(m => m.DeliveryComponent),
		resolve: { brands: BrandsResolver },
	},
	{
		path: 'provider',
		loadComponent: () => import('./provider/provider.component').then(m => m.ProviderComponent),
		resolve: { brands: BrandsResolver },
	},
	{
		path: 'remont',
		loadComponent: () => import('./remont/remont.component').then(m => m.RemontComponent),
		resolve: { brands: BrandsResolver },
	},
	{
		path: 'orders',
		canActivate: [AuthGuard],
		loadComponent: () =>
			import('./orders-page/orders-page.component').then(m => m.OrdersPageComponent),
	},
	{
		path: 'cart',
		loadComponent: () =>
			import('./cart-page/cart-page.component').then(m => m.CartPageComponent),
	},
	{
		path: 'api',
		loadComponent: () => import('./api-page/api-page.component').then(m => m.ApiPageComponent),
	},
	{
		path: 'loyalty',
		loadComponent: () =>
			import('./loyalty-page/loyalty-page.component').then(m => m.LoyaltyPageComponent),
	},
	{
		path: 'refund',
		loadComponent: () =>
			import('./refund-page/refund-page.component').then(m => m.RefundPageComponent),
	},
	{
		path: 'tasktable',
		loadComponent: () =>
			import('./tasktable-page/tasktable-page.component').then(m => m.TasktablePageComponent),
	},
	{
		path: 'offers',
		children: [
			{
				path: '',
				loadComponent: () =>
					import('./offers-page/offers-page.component').then(m => m.OffersPageComponent),
			},
			{
				path: ':brand/:oem',
				loadComponent: () =>
					import('./offers-page/offers-page.component').then(m => m.OffersPageComponent),
			},
		],
	},
];
