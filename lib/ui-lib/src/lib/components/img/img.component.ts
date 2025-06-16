import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { NgClass, NgIf } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { IconComponent } from '../icon/icon.component';
import { CaptionComponent } from '../typography/caption/caption.component';
import { ImgboxDirective } from '../../../../../shared/src/lib/directives/imgbox.directive';

@Component({
	selector: 'lib-img',
	imports: [NgClass, NgIf, LucideAngularModule, IconComponent, CaptionComponent, ImgboxDirective],
	templateUrl: './img.component.html',
	styleUrl: './img.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class ImgComponent {
	@Input() src = '';
	@Input() alt = 'Изображение';
	@Input() width?: string;
	@Input() height?: string;
	@Input() full = true; // Растягивать на 100%
	@Input() aspectRatio?: string; // Пропорции, например, '16/9'
	@Input() objectFit?: string;
	isError = false;
	@Input() isEtsImgBox!: boolean;

	onError() {
		this.isError = true;
	}
}
