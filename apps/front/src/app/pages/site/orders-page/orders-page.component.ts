import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
	selector: 'ets-orders-page',
	imports: [CommonModule],
	templateUrl: './orders-page.component.html',
	styleUrl: './orders-page.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrdersPageComponent {}
