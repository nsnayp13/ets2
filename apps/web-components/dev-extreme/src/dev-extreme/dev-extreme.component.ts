import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output, ViewChild,

} from '@angular/core';
import {
  DxDataGridModule,
  DxPopupComponent,
  DxPopupModule,
  DxScrollViewModule,
  DxSelectBoxModule,
  DxTemplateModule
} from 'devextreme-angular';

@Component({
	selector: 'app-dev-extreme',
	standalone: true,
	template: `
		@if (type == 'SelectBox') {
			<dx-select-box (onInitialized)="onInstance($event)"></dx-select-box>
		}

		@if (type == 'Grid') {
			<dx-data-grid (onInitialized)="onInstance($event)"></dx-data-grid>
		}

		@if (type == 'Popup') {
			<dx-popup #popup (onInitialized)="onInstance($event)">
        <div *dxTemplate="let data of 'content'">
            <ng-content></ng-content>
        </div>
      </dx-popup>
		}

		@if (type == 'ScrollView') {
			<dx-scroll-view (onInitialized)="onInstance($event)"></dx-scroll-view>
		}
	`,
	imports: [DxDataGridModule, DxSelectBoxModule, DxPopupModule, DxScrollViewModule, DxTemplateModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DevExtremeComponent implements AfterViewInit  {
	@Input() type: 'Grid' | 'SelectBox' | 'Popup' |'ScrollView' = 'Grid';
	@Output() dgInstance = new EventEmitter<string>();
	@Output() selectBoxInstance = new EventEmitter<string>();
  @Output() scrollViewInstance = new EventEmitter<string>();


  @Output() popupInstance = new EventEmitter<string>();
  @Output() popupComponent = new EventEmitter<DxPopupComponent>();
  @ViewChild('popup', { static: false }) popup!: DxPopupComponent;

	onInstance($event: any) {
		if (this.type === 'Grid') {
			this.dgInstance.emit($event);
		}

		if (this.type === 'SelectBox') {
			this.selectBoxInstance.emit($event);
		}

		if (this.type === 'Popup') {
			this.popupInstance.emit($event);
		}

    if (this.type === 'ScrollView') {
      this.scrollViewInstance.emit($event);
    }
	}

  ngAfterViewInit(){
    if (this.type === 'Popup') {
      this.popupComponent.emit(this.popup);
    }
  }

}
