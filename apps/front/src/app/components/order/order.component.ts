import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Order } from '../../../../../common/back-gql/graphql';

@Component({
	selector: 'ets-order',
	imports: [CommonModule],
	templateUrl: './order.component.html',
	styleUrl: './order.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderComponent {
	@Input() data: Order[] = [];
}
