import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CaptionComponent } from '@ui/components/typography/caption/caption.component';
import { ReactiveFormsModule } from '@angular/forms';

interface SelectOption {
  value: string;
  label: string;
}

@Component({
	selector: 'lib-select',
	standalone: true,
	imports: [CommonModule, CaptionComponent, ReactiveFormsModule],
	templateUrl: './select.component.html',
	styleUrl: './select.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectComponent {
  @Input() label: string = '';
  @Input() size: 'sm' | 'md' | 'lg' = 'md';
  @Input() data: SelectOption[] = []; // Массив объектов с value и label

  @Input() placeholder: string = 'Выберите вариант';
  @Input() error: string = '';
  @Output() selectionChange = new EventEmitter<string>();

  onDataChange(event: Event) {
    const value = (event.target as HTMLSelectElement).value;
    this.selectionChange.emit(value);
  }
}
