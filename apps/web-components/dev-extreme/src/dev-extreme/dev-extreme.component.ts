import '../locale-setup';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output,
  ViewChild,
} from '@angular/core';
import {
  DxDataGridModule,
  DxPopupComponent,
  DxPopupModule,
  DxScrollViewModule,
  DxSelectBoxModule,
  DxTemplateModule,
} from 'devextreme-angular';
import { exportDataGrid } from 'devextreme/excel_exporter';
import { Workbook } from 'devextreme-exceljs-fork';
import { saveAs } from 'file-saver';

@Component({
	selector: 'app-dev-extreme',
	standalone: true,
	template: `
		@if (type == 'SelectBox') {
			<dx-select-box (onInitialized)="onInstance($event)"></dx-select-box>
		}

		@if (type == 'Grid') {
			<dx-data-grid (onInitialized)="onInstance($event)" (onExporting)="onExporting($event)"></dx-data-grid>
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

	onExporting(e: any) {
		e.cancel = true;
		const workbook = new Workbook();
		const worksheet = workbook.addWorksheet('Data');
		exportDataGrid({ component: e.component, worksheet, autoFilterEnabled: true }).then(() => {
			workbook.xlsx.writeBuffer().then((buffer: BlobPart) => {
				saveAs(new Blob([buffer], { type: 'application/octet-stream' }), 'Data.xlsx');
			});
		});
	}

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
