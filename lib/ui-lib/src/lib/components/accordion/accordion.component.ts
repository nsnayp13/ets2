import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';

@Component({
  selector: 'lib-accordion',
  imports: [CommonModule, LucideAngularModule],
  templateUrl: './accordion.component.html',
  styleUrl: './accordion.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true
})
export class AccordionComponent {
	@Input() items: { title: string; content: string }[] = [];
	@Input() size: 'sm' | 'md' | 'lg' = 'md';
	@Input() color: 'bg-blue-500' | 'bg-red-500' | 'bg-green-500' = 'bg-blue-500'; // Цвет заголовка

	activeIndex: number | null = null; // Индекс открытого элемента

	toggleItem(index: number) {
		this.activeIndex = this.activeIndex === index ? null : index;
	}

	getClasses(index: number, activeIndex: number | null) {
		return {
			['size-' + this.size]: true, // Динамический класс
			[this.color]: activeIndex === index,
			'bg-gray-500': activeIndex !== index,
		};
	}
}
