import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { NgClass, NgIf } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { IconComponent } from '@ui/components/icon/icon.component';
import { CaptionComponent } from '@ui/components/typography/caption/caption.component';

@Component({
	selector: 'lib-img',
	imports: [NgClass, NgIf, LucideAngularModule, IconComponent, CaptionComponent],
	templateUrl: './img.component.html',
	styleUrl: './img.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImgComponent {
	@Input() src: string = '';
	@Input() alt: string = 'Изображение'; // Альтернативный текст
	@Input() width?: string;
	@Input() height?: string;
	@Input() full: boolean = false; // Растягивать на 100%
	@Input() aspectRatio?: string; // Пропорции, например, '16/9'

	isError: boolean = false; // Флаг ошибки загрузки

	onError() {
		this.isError = true;
	}
}
