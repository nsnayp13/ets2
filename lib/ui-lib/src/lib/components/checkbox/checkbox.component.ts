import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
	selector: 'lib-checkbox',
	imports: [CommonModule, FormsModule],
	templateUrl: './checkbox.component.html',
	styleUrl: './checkbox.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckboxComponent {
	@Input() label: string = '';
	@Input() size: 'sm' | 'md' | 'lg' = 'md'; // Размеры чекбокса
	@Input() checked: boolean = false;

	get checkboxSize() {
		return {
			'h-4 w-4': this.size === 'sm',
			'h-6 w-6': this.size === 'md',
			'h-8 w-8': this.size === 'lg',
		};
	}
}
