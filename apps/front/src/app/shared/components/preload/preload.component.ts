import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
	selector: 'ets-preload',
	imports: [CommonModule],
	templateUrl: './preload.component.html',
	styleUrl: './preload.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PreloadComponent {}
