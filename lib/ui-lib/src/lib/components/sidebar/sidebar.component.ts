import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';

@Component({
	selector: 'lib-sidebar',
	imports: [CommonModule, LucideAngularModule],
	templateUrl: './sidebar.component.html',
	styleUrl: './sidebar.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SidebarComponent {
	@Input() width = '340px';
	@Input() collapsedWidth = '4rem';
	@Input() showToggle = false;

	isCollapsed = false;

	toggleSidebar() {
		this.isCollapsed = !this.isCollapsed;
	}
}
