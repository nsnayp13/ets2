import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
	selector: 'ets-empty-data',
	imports: [CommonModule],
	templateUrl: './empty-data.component.html',
	styleUrl: './empty-data.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmptyDataComponent {}
