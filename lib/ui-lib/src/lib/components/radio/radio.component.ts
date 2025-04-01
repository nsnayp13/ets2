import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
	selector: 'lib-radio',
	imports: [CommonModule],
	templateUrl: './radio.component.html',
	styleUrl: './radio.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RadioComponent {}
