import { AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, HostListener, ViewChild } from '@angular/core';
import { CurrencyPipe, NgClass, NgForOf, NgIf } from '@angular/common';
import { MenuComponent } from '@app/shared/components/menu/menu.component';
import { IconComponent } from '@ui/components/icon/icon.component';
import { CaptionComponent } from '@ui/components/typography/caption/caption.component';
import { LucideAngularModule } from 'lucide-angular';
import { TagComponent } from '@ui/components/tag/tag.component';
import { CardComponent } from '@ui/components/card/card.component';
import { TooltipComponent } from '@ui/components/tooltip/tooltip.component';
import { TruncateTextDirective } from '@app/shared/directives/truncate-text.directive';
import { FormsModule } from '@angular/forms';
import { SelectComponent } from '@ui/components/select/select.component';
import { SearchInputHistoryComponent } from '@ui/components/inputs/search-input-histor/search-input-history.component';
import { SearchInputComponent } from '@ui/components/inputs/search-input/search-input.component';
import { RouterLink, ɵEmptyOutletComponent } from '@angular/router';


@Component({
	selector: 'ets-header',
	imports: [
		NgClass,
		MenuComponent,
		IconComponent,
		CaptionComponent,
		SearchInputHistoryComponent,
		LucideAngularModule,
		CurrencyPipe,
		TagComponent,
		CardComponent,
		TooltipComponent,
		TruncateTextDirective,
		FormsModule,
		NgForOf,
		SelectComponent,
		SearchInputComponent,
		NgIf,
		RouterLink,
	],
	templateUrl: './header.component.html',
	styleUrl: './header.component.scss',
	changeDetection: ChangeDetectionStrategy.Default,
	standalone: true,
})
export class HeaderComponent implements AfterViewInit {
	@ViewChild('popupMenu', { static: false }) popupMenu!: CardComponent;
	@ViewChild('buttonRef', { static: false }) buttonRef: ElementRef | undefined;

	isMenuOpen = false; // Управление состоянием бургер-меню
	isScrolled = false;

	toggleMenu() {
		this.isMenuOpen = !this.isMenuOpen;
	}

	@HostListener('window:scroll', [])
	onWindowScroll() {
		this.isScrolled = window.scrollY > 50;
	}

	ngAfterViewInit() {
		setTimeout(() => {
			// Ждем рендеринга
			console.log('popupMenu:', this.popupMenu);
		});
	}

	// menuItems = [
	// 	{ label: 'Главная', link: '/' },
	// 	{ label: 'О нас', link: '/about' },
	// 	{
	// 		label: 'Услуги!',
	// 		link: '/services',
	// 		submenu: [
	// 			{ label: 'Веб-разработка', link: '/services/web' },
	// 			{ label: 'Маркетинг', link: '/services/marketing' },
	// 			{ label: 'Дизайн', link: '/services/design' },
	// 		],
	// 	},
	// 	{ label: 'Контакты', link: '/contact' },
	// ];

	menuItems = [
		{ label: 'Главная', link: '/' },
		{ label: 'Бренды', link: '/brand' },
		{ label: 'Доставка', link: '/brand' },
		{ label: 'Контакты', link: '/brand' },
		{ label: 'Новости', link: '/brand' },
		{ label: 'Акции', link: '/brand' },
		{ label: 'Заявки', link: '/brand' },
		{ label: 'Ремонт КПП', link: '/brand' },
		{ label: 'Партнерам', link: '/brand' },
		{ label: 'Админ панель', link: '/admin' },
	];

	price = 10000;
	quantity = 1;
	userEmail = 'user@example.com';
	isPopupOpen = false;

	togglePopup() {
		this.isPopupOpen = !this.isPopupOpen;
	}

	menuItemsPopup = [
		{ url: '/order', label: 'Мои заказы', icon: 'file-text' },
		{ url: '/car', label: 'Мои корзины', icon: 'shopping-cart' },
		{ url: '/contacts', label: 'Контакты', icon: 'contact' },
		{ url: '/back', label: 'Возврат', icon: 'search' },
		{ url: '/api', label: 'API', icon: 'file-text' },
		{ url: '/bonus', label: 'Бонусная программа', icon: 'gift' },
		{ url: '/exit', label: 'Выход из кабинета', icon: 'log-out' },
		{ url: '/create-cabinet', label: 'Создать клиента', icon: 'file-user' },
		{ url: '/admin', label: 'Админ панель', icon: 'sliders-horizontal' },
		{ url: '/new-amdin-panel', label: 'Новая админка (версия для теста)', icon: 'monitor-cog' },
		{ url: '/sale', label: 'Модель продаж', icon: 'chart-no-axes-combined' },
		{ url: '/woki', label: 'База Знаний', icon: 'book-text' },
		{ url: '/task', label: 'Задачи', icon: 'list-todo' },
	];

	markup = [
		{ value: '0', label: '0' },
		{ value: '10', label: '+ 10%' },
		{ value: '20', label: '20%' },
	];

	clients = [
		{ value: 'active', label: 'Активный' },
		{ value: 'pending', label: 'Ожидание' },
		{ value: 'closed', label: 'Закрыт' },
	];

	onMarkupChange($event: string) {}

	categories = [
		{ id: 1, name: 'Технический Центр ИНФОРКОМ ООО' },
		{ id: 2, name: 'Трак Инжиниринг ООО Екатеринбург' },
		{ id: 3, name: 'ТракГруп ООО (Дебиторщик!)' },
		{ id: 4, name: 'Саратов-Терминал ООО' },
	];

	onCategorySelect(selectedItem: any) {
		console.log('Вы выбрали:', selectedItem);
	}

	@HostListener('document:click', ['$event'])
	onClickOutside(event: Event) {
		if (this.buttonRef && this.buttonRef.nativeElement.contains(event.target)) {
			return;
		}

		if (this.popupMenu && this.popupMenu.el && this.popupMenu.el.nativeElement) {
			if (!this.popupMenu.el.nativeElement.contains(event.target)) {
				console.log('Закрываем окно');
				this.isPopupOpen = false;
			}
		}
	}
}
