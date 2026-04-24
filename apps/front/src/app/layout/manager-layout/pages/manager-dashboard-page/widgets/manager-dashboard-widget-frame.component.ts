import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { SkeletonModule } from 'primeng/skeleton';
import { TagModule } from 'primeng/tag';

import type { Tone } from '../manager-dashboard.models';
import { tagSeverity } from '../manager-dashboard.utils';

@Component({
	selector: 'ets-manager-dashboard-widget-frame',
	standalone: true,
	imports: [CommonModule, ButtonModule, SkeletonModule, TagModule],
	templateUrl: './manager-dashboard-widget-frame.component.html',
	styleUrl: './manager-dashboard-widget-frame.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ManagerDashboardWidgetFrameComponent {
	readonly eyebrow = input<string>('');
	readonly title = input<string>('');
	readonly subtitle = input<string>('');
	readonly statusLabel = input<string>('');
	readonly statusTone = input<Tone>('secondary');
	readonly loading = input(false);
	readonly error = input<string | null>(null);
	readonly empty = input(false);
	readonly emptyTitle = input('Nothing to show');
	readonly emptyMessage = input('Data will appear here when the widget has something meaningful to display.');
	readonly bodyClass = input('flex min-h-0 flex-1 flex-col gap-4');

	protected readonly tagSeverity = tagSeverity;
}
