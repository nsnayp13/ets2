import { Route } from '@angular/router';
import { AdminScrollLayoutComponent } from '../../shared/layouts/admin-scroll-layout/admin-scroll-layout.component';

export const adminRoutes: Route[] = [
	{
		path: 'clients',
		loadComponent: () => import('./clients/clients.component').then(m => m.ClientsComponent),
	},
	{
		path: 'tasks',
		loadComponent: () =>
			import('./tasks-page/tasks-page.component').then(m => m.TasksPageComponent),
	},
	{
		path: 'clients/:id',
		loadComponent: () =>
			import('./client-form-page/client-form-page.component').then(
				m => m.ClientFormPageComponent,
			),
	},
	{
		path: 'pricelists',
		loadComponent: () =>
			import('./pricelist-layout/pricelist-layout.component').then(
				m => m.PricelistLayoutComponent,
			),
	},
	{
		path: 'price-downloads-list',
		loadComponent: () =>
			import('./price-downloads-list-page/price-downloads-list-page.component').then(
				m => m.PriceDownloadsListPageComponent,
			),
	},
	{
		path: 'clients2',
		loadComponent: () =>
			import('./client-layout/client-layout.component').then(m => m.ClientLayoutComponent),
	},
	{
		path: 'offer-request',
		loadComponent: () =>
			import('./offer-request/offer-request.component').then(m => m.OfferRequestComponent),
	},
	{
		path: 'business-activity',
		loadComponent: () =>
			import('./business-activity/business-activity.component').then(
				m => m.BusinessActivityComponent,
			),
	},
	{
		path: 'user-ext',
		loadComponent: () => import('./user-ext/user-ext.component').then(m => m.UserExtComponent),
	},
	{
		path: 'users',
		loadComponent: () =>
			import('./user-layout/user-layout.component').then(m => m.UserLayoutComponent),
	},
	{
		path: 'dashboard',
		loadComponent: () =>
			import('./dashboard/dashboard.component').then(m => m.DashboardComponent),
	},
	{
		path: 'procenki',
		loadComponent: () =>
			import('./procenki-list/procenki-list.component').then(m => m.ProcenkiListComponent),
	},
	{
		path: 'procenki/:id',
		loadComponent: () => import('./procenki/procenki.component').then(m => m.ProcenkiComponent),
	},
	{
		path: 'delivery-timeframes',
		loadComponent: () =>
			import('./delivery-timeframes/delivery-timeframes.component').then(
				m => m.DeliveryTimeframesComponent,
			),
	},
	{
		path: 'partner-period-map',
		loadComponent: () =>
			import('./partner-period-map/partner-period-map.component').then(
				m => m.PartnerPeriodMapComponent,
			),
	},
	{
		path: 'loyalty-stat',
		loadComponent: () =>
			import('./loyalty-stat-page/loyalty-stat-page.component').then(
				m => m.LoyaltyStatPageComponent,
			),
	},
	{
		path: 'offer-stock',
		loadComponent: () =>
			import('./offer-stock-page/offer-stock-page.component').then(
				m => m.OfferStockPageComponent,
			),
	},
	{
		path: 'rights',
		loadComponent: () =>
			import('./rights-page/rights-page.component').then(m => m.RightsPageComponent),
	},
	{
		path: 'refund-brand-responsibles',
		component: AdminScrollLayoutComponent,
		children: [
			{
				path: '',
				loadComponent: () =>
					import(
						'./refund-brand-responsibles-page/refund-brand-responsibles-page.component'
					).then(m => m.RefundBrandResponsiblesPageComponent),
			},
		],
	}
];
