import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Order } from '@common/back-gql/graphql';
import { ImgComponent } from '@ui/components/img/img.component';
import { NumberFormatPipe } from '../../../../../../lib/shared/src/lib/pipes/number-format.pipe';

@Component({
	selector: 'ets-order',
	imports: [CommonModule, ImgComponent, NumberFormatPipe],
	templateUrl: './order.component.html',
	styleUrl: './order.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderComponent {
	@Input() data: Order[] = [];
}
