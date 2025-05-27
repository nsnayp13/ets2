import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HeadlineComponent } from '@ui/components/typography/headline/headline.component';
import { HrComponent } from '@ui/components/hr/hr.component';
import { ImgComponent } from '@ui/components/img/img.component';
import { TextComponent } from '@ui/components/typography/text/text.component';
import { SliderComponent } from '@ui/components/sliders/slider/slider.component';

@Component({
	selector: 'ets-provider',
	imports: [
		CommonModule,
		HeadlineComponent,
		HrComponent,
		ImgComponent,
		TextComponent,
		SliderComponent,
	],
	templateUrl: './provider.component.html',
	styleUrl: './provider.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProviderComponent {}
