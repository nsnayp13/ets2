import { ChangeDetectionStrategy, Component, HostListener } from '@angular/core';
import { NgClass } from '@angular/common';
import { MenuComponent } from '@app/shared/components/menu/menu.component';
import { IconComponent } from '@ui/components/icon/icon.component';
import { CaptionComponent } from '@ui/components/typography/caption/caption.component';

@Component({
	selector: 'ets-header',
	imports: [NgClass, MenuComponent, IconComponent, CaptionComponent,],
	templateUrl: './header.component.html',
	styleUrl: './header.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class HeaderComponent {
	isMenuOpen = false; // Управление состоянием бургер-меню
	isScrolled = false; // Проверка прокрутки страницы

	// Открытие и закрытие бургер-меню
	toggleMenu() {
		this.isMenuOpen = !this.isMenuOpen;
	}

	// Слушаем скролл окна
	@HostListener('window:scroll', [])
	onWindowScroll() {
		this.isScrolled = window.scrollY > 50;
	}

	menuItems = [
		{ label: 'Главная', link: '/' },
		{ label: 'О нас', link: '/about' },
		{
			label: 'Услуги!',
			link: '/services',
			submenu: [
				{ label: 'Веб-разработка', link: '/services/web' },
				{ label: 'Маркетинг', link: '/services/marketing' },
				{ label: 'Дизайн', link: '/services/design' },
			],
		},
		{ label: 'Контакты', link: '/contact' },
	];
}
