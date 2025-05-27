import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CartComponent } from '../../../components/cart/cart.component';

@Component({
	selector: 'ets-basket',
	imports: [CommonModule, CartComponent],
	templateUrl: './basket.component.html',
	styleUrl: './basket.component.scss',
	standalone: true,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BasketComponent {}
