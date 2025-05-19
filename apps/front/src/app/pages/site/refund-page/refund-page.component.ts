import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
	selector: 'ets-refund-page',
	imports: [CommonModule],
	templateUrl: './refund-page.component.html',
	styleUrl: './refund-page.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RefundPageComponent {}
