import { ChangeDetectionStrategy, Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
	selector: 'lib-tag',
	standalone: true,
	imports: [CommonModule],
	templateUrl: './tag.component.html',
	styleUrls: ['./tag.component.css'],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TagComponent {
	@Input() size: 'xs' | 'sm' | 'md' | 'lg' = 'md';
	@Input() bgColor: string = 'bg-gray-100';
	@Input() textColor: string = 'text-black';
}
