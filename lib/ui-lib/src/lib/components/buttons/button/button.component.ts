import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
	selector: 'lib-button',
	standalone: true,
	imports: [CommonModule],
	templateUrl: './button.component.html',
	styleUrl: './button.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ButtonComponent {
  @Input() label = 'Button';
  @Input() color = 'blue';        // Цвет кнопки (по умолчанию синий)
  @Input() size = 'md';           // Размер кнопки (по умолчанию средний)
  @Input() disabled = false;     // Состояние кнопки (по умолчанию не отключена)

  @Output() buttonClicked = new EventEmitter<string>();

  handleClick() {
    this.buttonClicked.emit();
  }
}
