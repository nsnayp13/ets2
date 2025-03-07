import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
	selector: 'lib-button',
	standalone: true,
	imports: [CommonModule],
	templateUrl: './button.component.html',
	styleUrl: './button.component.scss',
})
export class ButtonComponent {
  @Input() size: 'sm' | 'md' | 'lg' = 'md'; // Размер кнопки
  @Input() type: 'primary' | 'secondary' | 'danger' = 'primary'; // Тип кнопки
  @Input() disabled = false; // Состояние кнопки (disabled)

  @Output() buttonClicked = new EventEmitter<string>();

  handleClick() {
    this.buttonClicked.emit();
  }
}
