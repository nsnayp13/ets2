import {
	ChangeDetectionStrategy,
	Component,
	computed,
	EventEmitter,
	Input,
	Output,
} from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
	selector: 'ets-add-basket-button',
	imports: [CommonModule],
	templateUrl: './add-basket-button.component.html',
	styleUrl: './add-basket-button.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddBasketButtonComponent {
	@Input() isAdded = false;
	@Input() disabled = false;
	@Input() quantity = 1; // текущее количество (например, inputQuantity())
	@Input() addedQuantity = 0; // количество в корзине для бейджа
	@Input() size: 'small' | 'medium' | 'large' = 'medium';
	@Input() color: 'primary' | 'secondary' = 'primary';

	@Output() toggled = new EventEmitter<void>();

	// Класс кнопки (без цветового класса, цвет задаётся по isAdded)
	buttonClass = computed(
		() => `w-8 h-8 flex items-center justify-center rounded-r btn-${this.size}`,
	);

	onClick() {
		if (this.disabled) return;
		this.toggled.emit();
	}
}
