import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
	selector: 'ets-cart-page',
	imports: [CommonModule],
	templateUrl: './cart-page.component.html',
	styleUrl: './cart-page.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartPageComponent {}
