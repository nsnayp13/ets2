import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
	selector: 'ets-basket',
	imports: [CommonModule],
	templateUrl: './basket.component.html',
	styleUrl: './basket.component.scss',
	standalone: true,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BasketComponent {}
