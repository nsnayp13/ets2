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
  // @Input() public type:
  //   | 'primary'
  //   | 'secondary'
  //   | 'muted'
  //   | 'tertiary'
  //   | 'quaternary'
  //   | 'usually'
  //   | 'outline' = 'primary';

  // @Input() public size: 'large' | 'medium' | 'small' = 'medium';

  // Входные параметры для компонента
  @Input() label: string = 'Button';      // Текст на кнопке
  @Input() color: string = 'blue';        // Цвет кнопки (по умолчанию синий)
  @Input() size: string = 'md';           // Размер кнопки (по умолчанию средний)
  @Input() disabled: boolean = false;     // Состояние кнопки (по умолчанию не отключена)

  @Output() buttonClicked = new EventEmitter<string>(); // Создаем событие

  handleClick() {
    this.buttonClicked.emit(); // Отправляем событие
  }
}
