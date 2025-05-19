import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
	selector: 'ets-loyalty-page',
	imports: [CommonModule],
	templateUrl: './loyalty-page.component.html',
	styleUrl: './loyalty-page.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoyaltyPageComponent {}
