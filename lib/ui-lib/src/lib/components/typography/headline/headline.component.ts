import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
	selector: 'lib-headline',
	imports: [CommonModule],
	templateUrl: './headline.component.html',
	styleUrl: './headline.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
})
export class HeadlineComponent {
  @Input() level: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' = 'h2';
  @Input() align: 'text-left' | 'text-center' | 'text-right' = 'text-left';
  @Input() color: string = 'text-black-500';
  @Input() caps: 'uppercase' | 'lowercase' | 'capitalize' = 'uppercase';
}
