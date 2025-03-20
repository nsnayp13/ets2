import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { HeaderComponent } from '@app/shared/components/header/header.component';
import { fadeAnimation } from '@app/pages/site/animations';
import { FooterComponent } from '@app/shared/components/footer/footer.component';

@Component({
	selector: 'ets-new-layout',
	standalone: true,
	imports: [CommonModule, RouterOutlet, HeaderComponent, FooterComponent],
	templateUrl: './layout.component.html',
	styleUrls: ['./layout.component.scss'],
	changeDetection: ChangeDetectionStrategy.OnPush,
	animations: [fadeAnimation],
})
export class LayoutComponent {}
