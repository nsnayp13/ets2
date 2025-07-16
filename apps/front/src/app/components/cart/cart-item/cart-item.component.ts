import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BasketModel } from '@common/back-gql/graphql';

@Component({
	selector: 'ets-cart-item',
	imports: [CommonModule],
	templateUrl: './cart-item.component.html',
	styleUrl: './cart-item.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartItemComponent {
	@Input() item?: BasketModel;
}
