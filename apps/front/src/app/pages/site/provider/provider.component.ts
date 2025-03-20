import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HeadlineComponent } from '@ui/components/typography/headline/headline.component';

@Component({
	selector: 'ets-provider',
	imports: [CommonModule, HeadlineComponent],
	templateUrl: './provider.component.html',
	styleUrl: './provider.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProviderComponent {}
