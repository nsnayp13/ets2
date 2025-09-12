import {
	AfterContentInit,
	Component,
	ContentChildren,
	EventEmitter,
	Input,
	Output,
	QueryList,
} from '@angular/core';

import { ControlViewInterface, CONTROL_TEMPLATE } from '../interfaces';

@Component({
	selector: 'lib-control-view',
	templateUrl: './control-view.component.html',
	styleUrls: ['./control-view.component.scss'],
	providers: [
		{
			provide: CONTROL_TEMPLATE,
			useExisting: ControlViewComponent,
		},
	],
})
export class ControlViewComponent implements ControlViewInterface, AfterContentInit {
	@Output() clickedToEdit = new EventEmitter<boolean>();
	@Input() visible = true;

	@ContentChildren('clickToEdit') clickToEdit!: QueryList<any>;

	ngAfterContentInit() {
		if (this.clickToEdit) {
			this.clickToEdit
				.toArray()
				.map(clickToEdit =>
					clickToEdit.nativeElement.addEventListener('click', () =>
						this.clickedToEdit.emit(true),
					),
				);
		}
	}
}
