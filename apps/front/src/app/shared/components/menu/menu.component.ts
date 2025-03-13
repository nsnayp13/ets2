import { ChangeDetectionStrategy, Component, HostListener, Input, OnInit } from '@angular/core';
import { NgClass, NgForOf, NgIf } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
	selector: 'ets-menu',
	imports: [NgClass, RouterLink, NgIf, NgForOf],
	templateUrl: './menu.component.html',
	styleUrl: './menu.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class MenuComponent implements OnInit {
	@Input() open: boolean | undefined;

	@Input() menuItems: {
		label: string;
		link?: string;
		submenu?: { label: string; link: string }[];
	}[] = [];

	isMenuOpen = false;
	isMenuVisible = true;

	lastScrollY = 0;
	screenWidth = window.innerWidth; // Отслеживаем ширину экрана

	ngOnInit() {
		console.log('menuItems', this.menuItems);
	}

	// Закрываем меню при изменении размера экрана
	@HostListener('window:resize', ['$event'])
	onResize(event: any) {
		this.screenWidth = event.target.innerWidth;
		if (this.screenWidth >= 768) {
			// Закрываем меню при расширении экрана на Desktop
			this.isMenuOpen = false;
		}
	}

	// Отслеживание скролла (плавающее меню)
	@HostListener('window:scroll', [])
	onWindowScroll() {
		const currentScrollY = window.scrollY;
		this.isMenuVisible = currentScrollY < this.lastScrollY;
		this.lastScrollY = currentScrollY;
	}

	expandedItems: { [key: string]: boolean } = {}; // Храним состояние открытых пунктов

	// Переключение подменю на мобильных
	toggleSubmenu(index: number) {
		this.expandedItems[index] = !this.expandedItems[index];
	}
}
