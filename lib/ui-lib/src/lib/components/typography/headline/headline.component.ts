import {
	ChangeDetectionStrategy,
	Component,
	Input,
	AfterViewInit,
	ChangeDetectorRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { trigger, transition, style, animate, state } from '@angular/animations';

@Component({
	selector: 'lib-headline',
	imports: [CommonModule],
	templateUrl: './headline.component.html',
	styleUrl: './headline.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
	animations: [
		trigger('fadeInSlideDown', [
			state('hidden', style({ opacity: 0, transform: 'translateY(-20px)' })),
			state('visible', style({ opacity: 1, transform: 'translateY(0)' })),
			transition('hidden => visible', [animate('600ms cubic-bezier(0.4, 0, 0.2, 1)')]),
		]),
	],
})
export class HeadlineComponent implements AfterViewInit {
	@Input() level: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' = 'h2';
	@Input() align: 'text-left' | 'text-center' | 'text-right' = 'text-left';
	@Input() color: string = 'text-black-500';
	@Input() caps: 'uppercase' | 'lowercase' | 'capitalize' = 'uppercase';
	@Input() animate: boolean = false; // Можно отключить анимацию, если нужно

	animationState = 'hidden';

	constructor(private cdr: ChangeDetectorRef) {}

	ngAfterViewInit(): void {
		if (this.animate) {
			// Используем setTimeout для запуска анимации после инициализации
			setTimeout(() => {
				this.animationState = 'visible';
				this.cdr.detectChanges();
			}, 10);
		} else {
			this.animationState = 'visible';
			this.cdr.detectChanges();
		}
	}
}
