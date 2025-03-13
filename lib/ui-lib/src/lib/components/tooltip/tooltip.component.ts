import { ChangeDetectionStrategy, Component, HostListener, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';

@Component({
	selector: 'lib-tooltip',
	imports: [CommonModule, LucideAngularModule],
	templateUrl: './tooltip.component.html',
	styleUrl: './tooltip.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TooltipComponent {
	@Input() text: string = 'Подсказка';
	@Input() size: 'sm' | 'md' | 'lg' = 'md';
	@Input() bgColor: string = 'bg-gray-900';
	@Input() status: 'base' | 'error' | 'warning' | 'success'  = 'base';
  @Input() position: 'top' | 'bottom' | 'left' | 'right' = 'top';

  isVisible = false;

  get positionClass() {
    return {
      top: 'tooltip-top',
      bottom: 'tooltip-bottom',
      left: 'tooltip-left',
      right: 'tooltip-right'
    }[this.position];
  }

	@HostListener('mouseenter')
	onMouseEnter() {
		this.isVisible = true;
	}

	@HostListener('mouseleave')
	onMouseLeave() {
		this.isVisible = false;
	}
}
