import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
	selector: 'lib-button',
	standalone: true,
	imports: [CommonModule],
	templateUrl: './button.component.html',
	styleUrl: './button.component.css',
})
export class ButtonComponent {
	@Input() nativeType: 'button' | 'submit' | 'reset' = 'button';
	@Input() size: 'sm' | 'md' | 'lg' = 'md';
	@Input() type:
		| 'primary'
		| 'secondary'
		| 'outline'
		| 'outline-danger'
		| 'danger'
		| 'success'
		| 'warning'
		| 'info' = 'primary';
	@Input() disabled = false;
	@Input() active = false;
	@Input() label?: string;
	@Input() icon?: string;
	@Input() iconPosition: 'left' | 'right' = 'left';
	@Input() iconLeft?: string;
	@Input() iconRight?: string;

	@Output() buttonClicked = new EventEmitter<string>();

	handleClick() {
		this.buttonClicked.emit();
	}
}
