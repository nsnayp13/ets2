import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppRoutes } from 'apps/common/routes';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';

@Component({
	selector: 'ets-empty-layout',
    standalone: true,
    imports: [CommonModule, RouterOutlet],
	  templateUrl: './empty-layout.component.html',
	  styleUrls: ['./empty-layout.component.scss'],
	  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmptyLayoutComponent {
	protected readonly AppRoutes = AppRoutes;
}
