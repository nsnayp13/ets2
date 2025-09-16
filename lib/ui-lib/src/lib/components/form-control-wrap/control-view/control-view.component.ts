import {
	AfterContentInit,
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	ContentChildren,
	EventEmitter,
	Input,
	Output,
	QueryList,
} from '@angular/core';
import { CommonModule } from '@angular/common';

import { ControlViewInterface, CONTROL_TEMPLATE } from '../interfaces';

@Component({
	selector: 'lib-control-view',
	templateUrl: './control-view.component.html',
	styleUrls: ['./control-view.component.scss'],
	imports: [CommonModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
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

	constructor(private cdr: ChangeDetectorRef) {}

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

	setVisible(visible: boolean) {
		this.visible = visible;
		this.cdr.markForCheck();
	}
}
