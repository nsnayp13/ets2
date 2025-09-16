import {
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	ContentChild,
	Input,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ControlInterface, CONTROL_TEMPLATE } from '../interfaces';

@Component({
	selector: 'lib-control',
	templateUrl: './control.component.html',
	styleUrls: ['./control.component.scss'],
	imports: [CommonModule],
	standalone: true,
	changeDetection: ChangeDetectionStrategy.OnPush,
	providers: [
		{
			provide: CONTROL_TEMPLATE,
			useExisting: ControlComponent,
		},
	],
})
export class ControlComponent implements ControlInterface {
	@Input() visible = true;
	@ContentChild('focusOnOpen') control!: { nativeElement: { focus: () => void } };

	constructor(private cdr: ChangeDetectorRef) {}

	focus() {
		if (this.control && this.control.nativeElement) {
			this.control.nativeElement.focus();
		}
	}

	setVisible(visible: boolean) {
		this.visible = visible;
		this.cdr.markForCheck();
	}
}
