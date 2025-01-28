import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CaptionComponent } from '@app/shared/components/typography/caption/caption.component';

@Component({
	selector: 'ets-select',
	standalone: true,
	imports: [CommonModule, CaptionComponent],
	templateUrl: './select.component.html',
	styleUrl: './select.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectComponent {
	@Input() public size: 'large' | 'medium' | 'small' = 'medium';
	@Input() public label: string | undefined;
	@Input() public error: string | undefined;
	@Output() public onChange = new EventEmitter<any>();

	public onClick(el: EventTarget | null) {
		if (el) {
			this.onChange.emit((el as HTMLSelectElement).value);
		}
	}
}
