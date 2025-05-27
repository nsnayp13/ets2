import {
  ChangeDetectionStrategy,
  Component, EventEmitter,
  Input, Output
} from '@angular/core';
import {DxDataGridModule, DxSelectBoxModule} from "devextreme-angular";

@Component({
    selector: 'app-dev-extreme',
    standalone: true,
    template: `
        @if (type == 'SelectBox') {
            <dx-select-box
              (onInitialized)="onInstance($event)"
            ></dx-select-box>
        }

        @if (type == 'Grid') {
          <dx-data-grid
            (onInitialized)="onInstance($event)"
          ></dx-data-grid>
        }
    `,
  imports: [
    DxDataGridModule,
    DxSelectBoxModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DevExtremeComponent {
  @Input() type: 'Grid' | 'SelectBox' = 'Grid';
  @Output() dgInstance = new EventEmitter<string>();
  @Output() selectBoxInstance = new EventEmitter<string>();

  onInstance($event: any) {
    if(this.type === 'Grid') {
      this.dgInstance.emit($event)
    }

    if(this.type === 'SelectBox') {
      this.selectBoxInstance.emit($event)
    }
  }
}

