import {
	ChangeDetectionStrategy,
	Component,
	HostListener,
	Inject,
	Input,
	Output,
	EventEmitter,
	PLATFORM_ID,
} from '@angular/core';
import { isPlatformBrowser, NgClass, NgForOf, NgIf } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
	selector: 'ets-menu',
	imports: [NgClass, RouterLink, NgIf, NgForOf, RouterLinkActive],
	templateUrl: './menu.component.html',
	styleUrl: './menu.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class MenuComponent {
	@Input() open: boolean | undefined;
	@Output() menuClose = new EventEmitter<void>();

	@Input() menuItems: {
		label: string;
		link?: string;
		submenu?: { label: string; link: string }[];
	}[] = [];

	isMenuOpen = false;
	isMenuVisible = true;

	lastScrollY = 0;
	isBrowser = false;

	screenWidth: number | undefined;

	constructor(@Inject(PLATFORM_ID) private platformId: object) {
		this.isBrowser = isPlatformBrowser(this.platformId);

		if (this.isBrowser) {
			this.screenWidth = window.innerWidth;
		}
	}

	@HostListener('window:resize', ['$event'])
	onResize(_event: UIEvent) {
		this.screenWidth = window.innerWidth;
		if (this.screenWidth >= 768) {
			this.isMenuOpen = false;
		}
	}

	@HostListener('window:scroll', [])
	onWindowScroll() {
		const currentScrollY = window.scrollY;
		this.isMenuVisible = currentScrollY < this.lastScrollY;
		this.lastScrollY = currentScrollY;
	}

	expandedItems: { [key: string]: boolean } = {}; // Храним состояние открытых пунктов

	toggleSubmenu(index: number) {
		this.expandedItems[index] = !this.expandedItems[index];
	}

	closeMenu(): void {
		this.menuClose.emit();
	}

	onMenuItemClick(): void {
		// Закрываем меню при клике на пункт меню
		if (this.open) {
			this.closeMenu();
		}
	}
}
