import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, RouterOutlet } from '@angular/router';
import { MenuComponent } from '../../components/menu/menu.component';
import { NgIf } from '@angular/common';
import { PopupDynamicLayoutComponent } from '@ui/components/popup-dynamic-layout/popup-dynamic-layout.component';
import { PopupDynamicLayoutService } from '@ui/components/popup-dynamic-layout/popup-dynamic-layout.service';

@Component({
	selector: 'ets-full-layouts',
	imports: [RouterOutlet, MenuComponent, NgIf, PopupDynamicLayoutComponent],
	templateUrl: './full-layouts.component.html',
	styleUrl: './full-layouts.component.scss',
	providers: [PopupDynamicLayoutService],
})
export class FullLayoutsComponent implements OnInit {
	isMenuOpen = false;

	// { label: 'Доска', link: '/admin/dashboard' },
	// { label: 'Главная', link: '/admin' },
	// { label: 'Сайт', link: '/' },

	menuItems = [
		{ label: 'Клиенты', link: '/admin/clients' },
		{ label: 'Деловая активность', link: '/admin/business-activity' },
		{ label: 'Прайс-листы', link: '/admin/pricelists' },
		{ label: 'Пользователи', link: '/admin/users' },
		{ label: 'Проценки', link: '/admin/offer-request' },
	];

	public showMenu = true;

	constructor(private route: ActivatedRoute) {}

	ngOnInit() {
		this.route.queryParams.subscribe(params => {
			this.showMenu = params['fullScreen'] !== 'true';
		});
	}
}
