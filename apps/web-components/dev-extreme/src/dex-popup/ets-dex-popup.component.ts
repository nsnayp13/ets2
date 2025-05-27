import { ChangeDetectionStrategy, Component } from '@angular/core';
import {DxButtonModule, DxDataGridModule, DxPopupModule} from "devextreme-angular";

@Component({
    selector: 'app-ets-dex-popup',
    standalone: true,
    template: `
      <dx-popup
        [(visible)]="isPopupVisible"
        [hideOnOutsideClick]="true">
        <div>
          <p>
            Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.
            Penatibus et magnis dis parturient. Eget dolor morbi non arcu risus. Tristique magna sit amet purus gravida quis blandit.
            Auctor urna nunc id cursus metus aliquam eleifend mi in. Tellus orci ac auctor augue mauris augue neque gravida. Nullam vehicula ipsum a arcu.
            Nullam ac tortor vitae purus faucibus ornare suspendisse sed nisi. Cursus in hac habitasse platea dictumst. Egestas dui id ornare arcu.
            Dictumst vestibulum rhoncus est pellentesque elit ullamcorper dignissim.
          </p>
          <div>
            <dx-data-grid
              id="gridContainer"
              [keyExpr]="'id'"
              [showBorders]="true"
              [repaintChangesOnly]="true"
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
                <dxi-validation-rule type="required"></dxi-validation-rule>
              </dxi-column>
              <dxi-column dataField="ext" caption="Extension">
                <dxi-validation-rule type="required"></dxi-validation-rule>
              </dxi-column>
              <dxi-column dataField="providerId" caption="Provider Name">
                <dxi-validation-rule type="required"></dxi-validation-rule>
              </dxi-column>

              <dxo-load-panel [enabled]="true"></dxo-load-panel>
              <dxo-scrolling mode="infinite"></dxo-scrolling>

            </dx-data-grid>
          </div>
        </div>
      </dx-popup>
      <dx-button
        text="Open popup"
        (onClick)="togglePopup()">
      </dx-button>
    `,
    styles: ``,
  imports: [
    DxPopupModule,
    DxButtonModule,
    DxDataGridModule
  ],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class EtsDexPopupComponent {
  isPopupVisible: boolean;

  constructor() {
    this.isPopupVisible = true;
  }

  togglePopup(): void {
    this.isPopupVisible = !this.isPopupVisible;
  }
}
