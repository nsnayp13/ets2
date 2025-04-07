import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { NgClass, NgIf } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { IconComponent } from '@ui/components/icon/icon.component';
import { CaptionComponent } from '@ui/components/typography/caption/caption.component';
import { ImgboxDirective } from '@app/shared/directives/imgbox.directive';

@Component({
	selector: 'lib-img',
	imports: [NgClass, NgIf, LucideAngularModule, IconComponent, CaptionComponent, ImgboxDirective],
	templateUrl: './img.component.html',
	styleUrl: './img.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class ImgComponent {
	@Input() src: string = '';
	@Input() alt: string = 'Изображение';
	@Input() width?: string;
	@Input() height?: string;
	@Input() full: boolean = true; // Растягивать на 100%
	@Input() aspectRatio?: string; // Пропорции, например, '16/9'

	isError: boolean = false;
	@Input() isEtsImgBox!: boolean;

	onError() {
		this.isError = true;
	}
}
