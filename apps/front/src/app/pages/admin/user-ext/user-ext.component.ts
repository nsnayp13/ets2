import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
	selector: 'ets-user-ext',
	imports: [CommonModule],
	templateUrl: './user-ext.component.html',
	styleUrl: './user-ext.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserExtComponent {}
