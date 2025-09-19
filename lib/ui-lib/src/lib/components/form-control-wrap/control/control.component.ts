import { Component, ContentChild, Input } from '@angular/core';
import { ControlInterface, CONTROL_TEMPLATE } from '../interfaces';

@Component({
	selector: 'lib-control',
	templateUrl: './control.component.html',
	styleUrls: ['./control.component.scss'],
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

	focus() {
		if (this.control) {
			this.control.nativeElement.focus();
		}
	}
}
