import { ChangeDetectionStrategy, Component, HostListener } from '@angular/core';
import { CurrencyPipe, NgClass, NgIf } from '@angular/common';
import { MenuComponent } from '@app/shared/components/menu/menu.component';
import { IconComponent } from '@ui/components/icon/icon.component';
import { CaptionComponent } from '@ui/components/typography/caption/caption.component';
import { SearchInputHistoryComponent } from '@ui/components/inputs/search-input-history.component';
import { LucideAngularModule } from 'lucide-angular';
import { TagComponent } from '@ui/components/tag/tag.component';
import { CardComponent } from '@ui/components/card/card.component';
import { TooltipComponent } from '@ui/components/tooltip/tooltip.component';
import { AvatarComponent } from '@ui/components/avatar/avatar.component';
import { TruncateTextDirective } from '@app/shared/directives/truncate-text.directive';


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
		NgIf,
		TagComponent,
		CardComponent,
		TooltipComponent,
		TruncateTextDirective,
	],
	templateUrl: './header.component.html',
	styleUrl: './header.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class HeaderComponent {
	isMenuOpen = false; // Управление состоянием бургер-меню
	isScrolled = false;

	toggleMenu() {
		this.isMenuOpen = !this.isMenuOpen;
	}

	@HostListener('window:scroll', [])
	onWindowScroll() {
		this.isScrolled = window.scrollY > 50;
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
		{ label: 'Клиенты', link: '/admin/clients' },
		{ label: 'Деловая активность', link: '/admin/business-activity' },
	];

	price = 99.99;
	quantity = 1;
	userEmail = 'user@example.com';
	isPopupOpen = false;

	togglePopup() {
		this.isPopupOpen = !this.isPopupOpen;
	}

	increaseQuantity() {
		this.quantity++;
	}

	decreaseQuantity() {
		if (this.quantity > 1) {
			this.quantity--;
		}
	}
}
