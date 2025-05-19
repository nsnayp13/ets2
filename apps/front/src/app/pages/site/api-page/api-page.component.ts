import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
	selector: 'ets-api-page',
	imports: [CommonModule],
	templateUrl: './api-page.component.html',
	styleUrl: './api-page.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ApiPageComponent {}
