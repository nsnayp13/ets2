import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Order } from '@common/back-gql/graphql';
import { ImgComponent } from '@ui/components/img/img.component';
import { NumberFormatPipe } from '@shared/pipes/number-format.pipe';

@Component({
	selector: 'ets-order',
	standalone: true,
	imports: [CommonModule, ImgComponent, NumberFormatPipe],
	templateUrl: './order.component.html',
	styleUrl: './order.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderComponent {
	@Input() data: Order[] = [];
}
