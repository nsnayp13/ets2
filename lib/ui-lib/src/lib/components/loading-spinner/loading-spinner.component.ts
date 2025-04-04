import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
	selector: 'lib-loading-spinner',
	imports: [CommonModule],
	templateUrl: './loading-spinner.component.html',
	styleUrl: './loading-spinner.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoadingSpinnerComponent {
  @Input() size: string = 'w-10 h-10';
  @Input() color: string = 'text-blue-500';
  @Input() icon: string = 'spinner';
  @Input() customTemplate: boolean = false;


  getIconClasses(): string {
    switch (this.icon) {
      case 'dots': return 'animate-bounce';
      case 'circle': return 'animate-ping';
      default: return 'animate-spin'; // По умолчанию - спиннер
    }
  }
}
