import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';

@Component({
	selector: 'ets-site',
	imports: [CommonModule, RouterOutlet],
	templateUrl: './site.component.html',
	styleUrl: './site.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SiteComponent {}
