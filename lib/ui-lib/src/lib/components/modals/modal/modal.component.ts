import {
	ChangeDetectionStrategy,
	Component,
	EventEmitter,
	HostListener,
	Input,
	Output,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';

@Component({
	selector: 'lib-modal',
	imports: [CommonModule, LucideAngularModule],
	templateUrl: './modal.component.html',
	styleUrl: './modal.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ModalComponent {
	@Input() isOpen: boolean = false;
	@Input() visibilityCloseIcon: boolean = false;
	@Input() title: string = 'Модальное окно';
	@Input() width = 'max-w-lg';
	@Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<void>();

  @Input() showFooter: boolean = true;
  @Input() closable: boolean = true;
  @Input() position: 'center' | 'top' | 'bottom' | 'left' | 'right' = 'center';
  @Input() saveText: string = 'Сохранить';
  @Input() cancelText: string = 'Отмена';

	@HostListener('document:click', ['$event'])
	onClickOutside(event: Event) {
		if ((event.target as HTMLElement).classList.contains('modal-overlay')) {
			this.closeModal();
		}
	}

	closeModal() {
		this.close.emit();
	}

  @HostListener('document:keydown.escape', ['$event'])
  onEscape() {
    if (this.closable) this.close.emit();
  }

  onBackdropClick(event: MouseEvent) {
    if ((event.target as HTMLElement).classList.contains('modal-backdrop')) {
      if (this.closable) this.close.emit();
    }
  }

  getPositionClasses(): string {
    switch (this.position) {
      case 'top': return 'justify-center items-start pt-10';
      case 'bottom': return 'justify-center items-end pb-10';
      case 'left': return 'items-center justify-start pl-10';
      case 'right': return 'items-center justify-end pr-10';
      default: return 'items-center';
    }
  }
}
