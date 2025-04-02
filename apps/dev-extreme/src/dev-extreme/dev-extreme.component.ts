import {
  ChangeDetectionStrategy,
  Component, EventEmitter,
  Input,
  OnInit, Output
} from '@angular/core';
import {DxDataGridModule} from "devextreme-angular";
import {ICustomDisplayExpr} from "./dev-extreme.types";
import {DxDataGridTypes} from "devextreme-angular/ui/data-grid";

@Component({
    selector: 'app-dev-extreme',
    standalone: true,
    template: `
      <div class="dev-extreme">
        <dx-data-grid
          id="gridContainer"
          [keyExpr]="'id'"
          [dataSource]="userexts"
          [showBorders]="true"
          [repaintChangesOnly]="true"
          (onSaving)="onSaving($event)"
          (onEditorPreparing)="onEditorPreparing($event)"
        >
          <dxo-search-panel
            [visible]="true"
            [width]="240"
            placeholder="Search..."
          ></dxo-search-panel>
          <dxo-editing
            [allowAdding]="true"
            [allowDeleting]="true"
            [allowUpdating]="true"
            [(editRowKey)]="editRowKey"
            mode="popup">
            <dxo-form labelLocation="top"></dxo-form>
            <dxo-popup [showTitle]="true" title="Добавить нового пользователя"></dxo-popup>
          </dxo-editing>
          <dxi-column
            dataField="id"
            caption="Id"
            [sortIndex]="1"
            sortOrder="asc"
            [width]="50"
          ></dxi-column>
          <dxi-column dataField="userId" caption="User Name">
            <dxo-lookup
              [dataSource]="userdata"
              [displayExpr]="customDisplayExpr"
              valueExpr="id">
            </dxo-lookup>
            <dxi-validation-rule type="required"></dxi-validation-rule>
          </dxi-column>
          <dxi-column dataField="ext" caption="Extension">
            <dxi-validation-rule type="required"></dxi-validation-rule>
          </dxi-column>
          <dxi-column dataField="providerId" caption="Provider Name">
            <dxo-lookup
              [dataSource]="callproviderdata"
              displayExpr="name"
              valueExpr="id">
            </dxo-lookup>
            <dxi-validation-rule type="required"></dxi-validation-rule>
          </dxi-column>

          <dxo-load-panel [enabled]="true"></dxo-load-panel>
          <dxo-scrolling mode="infinite"></dxo-scrolling>

        </dx-data-grid>
      </div>
    `,
    styles: `
      dev-extreme {
        max-width: 100%;
        width: 100%;
      }
    `,
  imports: [
    DxDataGridModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DevExtremeComponent implements OnInit {
  @Input() label: string = '';
  @Input() userexts: any = '';
  @Input() callproviderdata: any = '';
  @Input() userdata: any = '';

  ngOnInit() {}

  public editRowKey?: null = null;

  public customDisplayExpr(data: ICustomDisplayExpr): string {
    if (data) {
      return data.lastName + ' ' + data.name;
    }

    return '';
  }

  public onEditorPreparing(e: any) {
    if (e.parentType === 'dataRow' && e.dataField === 'id') {
      e.editorOptions.disabled = typeof e.row?.data.StateID !== 'number';
    }
  }

  @Output() saving = new EventEmitter<DxDataGridTypes.SavingEvent>();

  onSaving($event: DxDataGridTypes.SavingEvent) {
    this.saving.emit($event);
  }
}
