import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterOutlet } from '@angular/router';
import { PopupDynamicLayoutComponent } from '@ui/components/popup-dynamic-layout/popup-dynamic-layout.component';
import { PopupDynamicLayoutService } from '@ui/components/popup-dynamic-layout/popup-dynamic-layout.service';
import { MegaMenu } from 'primeng/megamenu';

@Component({
	selector: 'ets-full-layouts',
	imports: [RouterOutlet, PopupDynamicLayoutComponent, MegaMenu],
	templateUrl: './full-layouts.component.html',
	styleUrl: './full-layouts.component.css',
	providers: [PopupDynamicLayoutService],
	standalone: true,
})
export class FullLayoutsComponent implements OnInit {
	isMenuOpen = false;

	menuItems = [
		{
			label: '',
			routerLink: '/',
			icon: 'pi pi-home',
		},
		{
			label: 'Клиенты',
			icon: 'pi pi-palette',
			items: [
				[
					{
						label: 'Клиенты',
						items: [
							{ label: 'Клиенты', routerLink: '/admin/clients' },
							{ label: 'Клиенты 2', routerLink: '/admin/clients2' },
						],
					},
				],
			],
		},
		{
			label: 'Прайслисты',
			icon: 'pi pi-palette',
			items: [
				[
					{
						label: 'Прайслисты',
						items: [{ label: 'Прайслисты', routerLink: '/admin/pricelists' }],
					},
				],
			],
		},
		{
			label: 'Пользователи',
			icon: 'pi pi-palette',
			items: [
				[
					{
						label: 'Пользователи',
						items: [{ label: 'Пользователи', routerLink: '/admin/users' }],
					},
				],
			],
		},
		{
			label: 'Товары',
			icon: 'pi pi-box',
			items: [
				[
					{
						label: 'Товары',
						items: [{ label: 'Наличие', routerLink: '/admin/offer-stock' }],
					},
				],
			],
		},

		// { label: 'Клиенты', link: '/admin/clients' },
		// { label: 'Деловая активность', link: '/admin/business-activity' },
		// { label: 'Прайс-листы', link: '/admin/pricelists' },
		// { label: 'Пользователи', link: '/admin/users' },
		{
			label: 'Админ',
			icon: 'pi pi-palette',
			items: [
				[
					{
						label: 'Настойки',
						items: [
							{ label: 'Проценки', routerLink: '/admin/procenki' },
							{ label: 'Сроки', routerLink: '/admin/delivery-timeframes' },
						],
					},
				],
			],
		},
	];

	public showMenu = true;

	private route = inject(ActivatedRoute);
	private router = inject(Router);

	ngOnInit() {
		this.route.queryParams.subscribe(params => {
			this.showMenu = params['fullScreen'] !== 'true';
		});
	}
}
