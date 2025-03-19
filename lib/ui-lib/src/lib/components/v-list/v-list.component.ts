import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ImgComponent } from '@ui/components/img/img.component';

interface IItem {
  name: string;
  imgSrc?: string;
}

@Component({
	selector: 'lib-v-list',
	imports: [CommonModule, ImgComponent],
	templateUrl: './v-list.component.html',
	styleUrl: './v-list.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VListComponent {
	@Input() items: IItem[] = []; // Принимает массив строк
	@Input() size: 'sm' | 'md' | 'lg' = 'md'; // Размер текста
	@Input() alignment: 'left' | 'center' | 'right' = 'left'; // Добавлен параметр
}
