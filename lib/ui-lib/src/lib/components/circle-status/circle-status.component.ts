import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
	selector: 'lib-circle-status',
	imports: [CommonModule],
	templateUrl: './circle-status.component.html',
	styleUrl: './circle-status.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CircleStatusComponent {
	@Input() productInStock: boolean | null | undefined;
	@Input() crossInStock: boolean | null | undefined;
	@Input() productInPartner: boolean | null | undefined;
	@Input() crossInPartner: boolean | null | undefined;

	getStatusColor(): string {
		if (this.productInStock || this.crossInStock) {
			return 'bg-green-500';
		}
		if (
			!this.productInStock &&
			!this.crossInStock &&
			!this.productInPartner &&
			!this.crossInPartner
		) {
			return 'bg-red-500';
		}
		return 'bg-gray-300';
	}
}
