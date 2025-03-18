import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
	selector: 'lib-v-list',
	imports: [CommonModule],
	templateUrl: './v-list.component.html',
	styleUrl: './v-list.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VListComponent {
  @Input() items: string[] = []; // Принимает массив строк
  @Input() size: 'sm' | 'md' | 'lg' = 'md'; // Размер текста
  @Input() alignment: 'left' | 'center' | 'right' = 'left'; // Добавлен параметр
}
