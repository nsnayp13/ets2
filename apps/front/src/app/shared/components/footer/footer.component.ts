import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HeadlineComponent } from '@ui/components/typography/headline/headline.component';
import { VListComponent } from '@ui/components/v-list/v-list.component';
import { LucideAngularModule } from 'lucide-angular';

@Component({
	selector: 'ets-footer',
	standalone: true,
	imports: [CommonModule, HeadlineComponent, VListComponent, LucideAngularModule],
	templateUrl: './footer.component.html',
	styleUrl: './footer.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FooterComponent {}
