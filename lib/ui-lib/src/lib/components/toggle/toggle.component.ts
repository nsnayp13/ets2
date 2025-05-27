import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
	selector: 'lib-toggle',
	imports: [CommonModule],
	templateUrl: './toggle.component.html',
	styleUrl: './toggle.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToggleComponent {}
