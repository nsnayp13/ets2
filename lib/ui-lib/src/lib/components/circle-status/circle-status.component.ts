import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { StockType } from '../../../../../../apps/common/back-gql/graphql';

@Component({
	selector: 'lib-circle-status',
	standalone: true,
	imports: [CommonModule],
	templateUrl: './circle-status.component.html',
	styleUrl: './circle-status.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CircleStatusComponent {
	@Input() stockType: StockType | null | undefined;

	getStatusColor(): string {
		return this.stockType
			? {
					CROSS_IN_STOCK: 'bg-green-500',
					PRODUCT_IN_STOCK: 'bg-green-500',
					PRODUCT_IN_PARTNER: 'bg-yellow-500',
					CROSS_IN_PARTNER: 'bg-yellow-500',
					NO_ONE: 'bg-gray-500',
				}[this.stockType] || 'bg-gray-500'
			: 'bg-gray-500';
	}
}
