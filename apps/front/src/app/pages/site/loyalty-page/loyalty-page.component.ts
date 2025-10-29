import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HeadlineComponent } from '@ui/components/typography/headline/headline.component';
import { TextComponent } from '@ui/components/typography/text/text.component';

@Component({
	selector: 'ets-loyalty-page',
	imports: [CommonModule, HeadlineComponent, TextComponent],
	templateUrl: './loyalty-page.component.html',
	styleUrl: './loyalty-page.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoyaltyPageComponent {}
