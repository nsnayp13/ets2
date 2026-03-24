import { Component, ElementRef, HostListener, Input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

interface MobileNavItem {
	label: string;
	path: string;
	icon?: string;
	componentRight?: string;
}

interface MobileNavGroup {
	title: string;
	icon: string;
	items: MobileNavItem[];
}

@Component({
	selector: 'ets-admin-mobile-menu',
	standalone: true,
	imports: [RouterLink],
	templateUrl: './admin-mobile-menu.component.html',
	styleUrl: './admin-mobile-menu.component.css',
})
export class AdminMobileMenuComponent {
	@Input() topLevelItems: MobileNavItem[] = [];
	@Input() navGroups: MobileNavGroup[] = [];
	@Input() currentUrl = '';

	readonly mobileMenuOpen = signal(false);
	readonly openMobileGroup = signal<string | null>(null);

	constructor(private readonly elementRef: ElementRef<HTMLElement>) {}

	toggleMobileMenu(): void {
		this.mobileMenuOpen.update(isOpen => !isOpen);
	}

	toggleMobileGroup(title: string): void {
		this.openMobileGroup.update(current => (current === title ? null : title));
	}

	closeMobileMenu(): void {
		this.mobileMenuOpen.set(false);
		this.openMobileGroup.set(null);
	}

	isItemActive(item: MobileNavItem): boolean {
		return (
			this.currentUrl === item.path ||
			(item.path !== '/layout/admin' && this.currentUrl.startsWith(item.path + '/'))
		);
	}

	isGroupActive(group: MobileNavGroup): boolean {
		return group.items.some(item => this.isItemActive(item));
	}

	@HostListener('document:click', ['$event'])
	onDocumentClick(event: MouseEvent): void {
		const target = event.target as Node;
		const el = this.elementRef.nativeElement;
		if (el && !el.contains(target)) {
			this.closeMobileMenu();
		}
	}
}
