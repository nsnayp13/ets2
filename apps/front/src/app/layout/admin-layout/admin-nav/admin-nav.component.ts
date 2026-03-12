import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

interface NavItem {
	label: string;
	path: string;
}

@Component({
	selector: 'ets-admin-nav',
	standalone: true,
	imports: [RouterLink, RouterLinkActive],
	templateUrl: './admin-nav.component.html',
	styleUrl: './admin-nav.component.css',
})
export class AdminNavComponent {
	readonly navItems: NavItem[] = [
		{ label: 'Главная', path: '/layout/admin' },
		{ label: 'KPI', path: '/layout/admin/kpi' },
		{ label: 'Таблица клиентов', path: '/layout/admin/clients-tables' },
		{ label: 'Клиенты', path: '/layout/admin/clients' },
		{ label: 'Клиенты 2', path: '/layout/admin/clients2' },
		{ label: 'Задачи', path: '/layout/admin/tasks' },
		{ label: 'Звонки', path: '/layout/admin/calls' },
		{ label: 'Реализации', path: '/layout/admin/realizations' },
		{ label: 'Прайслисты', path: '/layout/admin/pricelists' },
		{ label: 'Загрузки прайслистов', path: '/layout/admin/price-downloads-list' },
		{ label: 'Пользователи', path: '/layout/admin/users' },
		{ label: 'Наличие', path: '/layout/admin/offer-stock' },
		{ label: 'Проценки', path: '/layout/admin/procenki' },
		{ label: 'Сроки', path: '/layout/admin/delivery-timeframes' },
		{ label: 'Сроки по типам периода', path: '/layout/admin/partner-period-map' },
		{ label: 'Лояльность', path: '/layout/admin/loyalty/stat' },
		{ label: 'Права', path: '/layout/admin/rights' },
		{ label: 'Доки возвратов', path: '/layout/admin/refund-brand-responsibles' },
		{ label: 'Акции', path: '/layout/admin/promotions' },
	];
}
