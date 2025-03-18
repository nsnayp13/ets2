import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HeadlineComponent } from '@ui/components/typography/headline/headline.component';
import { VListComponent } from '@ui/components/v-list/v-list.component';
import { TextComponent } from '@ui/components/typography/text/text.component';
import { LucideAngularModule } from 'lucide-angular';
import { IconComponent } from '@ui/components/icon/icon.component';

@Component({
	selector: 'ets-footer',
	imports: [
		CommonModule,
		HeadlineComponent,
		VListComponent,
		TextComponent,
		LucideAngularModule,
	],
	templateUrl: './footer.component.html',
	styleUrl: './footer.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FooterComponent {}
