import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';

@Component({
	selector: 'ets-admin-scroll-layout',
	standalone: true,
	imports: [CommonModule, RouterOutlet],
	templateUrl: './admin-scroll-layout.component.html',
	styleUrls: ['./admin-scroll-layout.component.scss'],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminScrollLayoutComponent {}
