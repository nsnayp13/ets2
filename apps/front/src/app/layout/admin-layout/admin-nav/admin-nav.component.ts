import {
	Component,
	computed,
	DestroyRef,
	ElementRef,
	HostListener,
	inject,
	signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { AuthStore } from '../../stores';
import { AdminMobileMenuComponent } from './admin-mobile-menu/admin-mobile-menu.component';

export interface NavItem {
	label: string;
	path: string;
	/** Иконка PrimeNG (классы, напр. 'pi pi-home'). */
	icon?: string;
	/** Пункт показывается только при наличии права с этим ключом (profile.componentRights). */
	componentRight?: string;
}

interface NavGroup {
	title: string;
	/** Иконка PrimeNG (классы, напр. 'pi pi-briefcase'). */
	icon: string;
	items: NavItem[];
}

/** Пункты без группы — отображаются как обычные ссылки. */
const TOP_LEVEL_ITEMS: NavItem[] = [
	{ label: 'Главная', path: '/layout/admin', icon: 'pi pi-home' },
];

/** Группы с выпадающим меню. */
const NAV_GROUPS: NavGroup[] = [
	{
		title: 'Менеджеры',
		icon: 'pi pi-briefcase',
		items: [
			{ label: 'Задачи', path: '/layout/admin/tasks' },
			{ label: 'KPI', path: '/layout/admin/kpi', componentRight: 'statMonitorAccess' },
			{
				label: 'KPI New',
				path: '/layout/admin/kpi-new',
				componentRight: 'statMonitorAccess',
			},
			{
				label: 'Диаграмма постов (демо)',
				path: '/layout/admin/posts-gantt-demo',
			},
			{ label: 'Звонки', path: '/layout/admin/calls', componentRight: 'manager_calls' },
			{ label: 'Акции менеджеров', path: '/layout/admin/promotions' },
		],
	},

	{
		title: 'Клиенты',
		icon: 'pi pi-users',
		items: [
			{
				label: 'Таблица клиентов',
				path: '/layout/admin/clients-tables',
				componentRight: 'clients',
			},
			{ label: 'Заказы', path: '/layout/admin/orders', componentRight: 'clients' },
			{ label: 'Клиенты', path: '/layout/admin/clients', componentRight: 'clients' },
			{ label: 'Клиенты 2', path: '/layout/admin/clients2', componentRight: 'clients' },
			{
				label: 'Реализации',
				path: '/layout/admin/realizations',
				componentRight: 'admin_realizations',
			},
		],
	},
	{
		title: 'Прайслисты',
		icon: 'pi pi-list',
		items: [
			{
				label: 'Прайслисты',
				path: '/layout/admin/pricelists',
				componentRight: 'pricelist_table_view',
			},
			{
				label: 'Прайслисты автозагрузки',
				path: '/layout/admin/pricelists-autoload',
				componentRight: 'pricelist_table_view',
			},
			{
				label: 'Загрузки прайслистов',
				path: '/layout/admin/price-downloads-list',
				componentRight: 'pricelist_upload_table',
			},
		],
	},
	{
		title: 'Товары',
		icon: 'pi pi-box',
		items: [
			{ label: 'Наличие', path: '/layout/admin/offer-stock', componentRight: 'offer-stock' },
		],
	},
	{
		title: 'Логистика',
		icon: 'pi pi-truck',
		items: [
			// { label: 'Проценки', path: '/layout/admin/procenki' },
			{
				label: 'Сроки между подразделениями клиентские',
				path: '/layout/admin/delivery-timeframes',
				componentRight: 'partner_map',
			},
			{
				label: 'Сроки между подразделениями по типам периода',
				path: '/layout/admin/partner-period-map',
				componentRight: 'partner_map',
			},
			{
				label: 'Перемещения',
				path: '/layout/admin/ora-product-moves',
				componentRight: 'partner_map',
			},
		],
	},
	{
		title: 'Возвраты',
		icon: 'pi pi-replay',
		items: [
			{
				label: 'Таблица возвратов',
				path: '/layout/admin/refund-requests',
				componentRight: 'refund_manage',
			},
			{
				label: 'Канбан возвратов',
				path: '/layout/admin/refund-kanban',
				componentRight: 'refund_manage',
			},
			{
				label: 'Настройки возврата по качеству',
				path: '/layout/admin/refund-brand-responsibles',
				componentRight: 'refundResponsibleAccess',
			},
		],
	},
	{
		title: 'Маркетинг',
		icon: 'pi pi-gift',
		items: [
			{
				label: 'Отчет по наличию сувенирки',
				path: '/layout/admin/loyalty/stat',
				componentRight: 'souvenirReportAccess',
			},
			{
				label: 'Заказы сувенирки',
				path: '/layout/admin/loyalty/order',
				componentRight: 'souvenirReportAccess',
			},
			{
				label: 'Отчёт по бонусной программе',
				path: '/layout/admin/loyalty/summary',
				componentRight: 'bonus_loyalty_ozon_table',
			},
			{
				label: 'Отчёт по программе Ozon',
				path: '/layout/admin/loyalty/ozon-summary',
				componentRight: 'bonus_loyalty_ozon_table',
			},
		],
	},
	{
		title: 'Админ',
		icon: 'pi pi-cog',
		items: [
			{ label: 'Права', path: '/layout/admin/rights', componentRight: 'rightsAccess' },
			{ label: 'Пользователи', path: '/layout/admin/users', componentRight: 'admin_users' },
		],
	},
];

@Component({
	selector: 'ets-admin-nav',
	standalone: true,
	imports: [RouterLink, RouterLinkActive, AdminMobileMenuComponent],
	templateUrl: './admin-nav.component.html',
	styleUrl: './admin-nav.component.css',
})
export class AdminNavComponent {
	private readonly authStore = inject(AuthStore);
	private readonly elementRef = inject(ElementRef<HTMLElement>);
	private readonly router = inject(Router);
	private readonly destroyRef = inject(DestroyRef);

	/** Открытая группа (title) или null. */
	readonly openGroup = signal<string | null>(null);

	/** Текущий URL для подсветки активной группы. */
	readonly currentUrl = signal(this.router.url);

	constructor() {
		this.router.events
			.pipe(
				filter((e): e is NavigationEnd => e instanceof NavigationEnd),
				takeUntilDestroyed(this.destroyRef),
			)
			.subscribe(e => this.currentUrl.set(e.url));
	}

	/** true, если текущая страница входит в эту группу. */
	isGroupActive(group: { items: NavItem[] }): boolean {
		const url = this.currentUrl();
		return group.items.some(
			item =>
				url === item.path ||
				(item.path !== '/layout/admin' && url.startsWith(item.path + '/')),
		);
	}

	toggleGroup(title: string): void {
		this.openGroup.update(current => (current === title ? null : title));
	}

	closeGroup(): void {
		this.openGroup.set(null);
	}

	@HostListener('document:click', ['$event'])
	onDocumentClick(event: MouseEvent): void {
		const target = event.target as Node;
		const el = this.elementRef.nativeElement;
		if (el && !el.contains(target)) {
			this.openGroup.set(null);
		}
	}

	private itemVisible(item: NavItem): boolean {
		return !item.componentRight || this.authStore.hasComponentRight(item.componentRight);
	}

	/** Верхнеуровневые пункты с учётом прав. */
	readonly topLevelItems = computed(() => TOP_LEVEL_ITEMS.filter(item => this.itemVisible(item)));

	/** Группы: только видимые по правам пункты; раздел скрыт, если ни одной ссылки недоступно. */
	readonly navGroups = computed(() =>
		NAV_GROUPS.map(group => ({
			title: group.title,
			icon: group.icon,
			items: group.items.filter(item => this.itemVisible(item)),
		})).filter(g => g.items.length > 0),
	);
}
