import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
	selector: 'ets-site',
	imports: [CommonModule],
	templateUrl: './site.component.html',
	styleUrl: './site.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SiteComponent {}
