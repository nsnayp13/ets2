import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
	selector: 'ets-loyalty-stat',
	imports: [CommonModule],
	templateUrl: './loyalty-stat.component.html',
	styleUrl: './loyalty-stat.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoyaltyStatComponent {}
