import {Component, ViewEncapsulation} from '@angular/core';
import {CommonModule} from '@angular/common';
import {DxDataGridModule} from "devextreme-angular";

@Component({
  selector: 'app-nx-welcome',
  standalone: true,
  imports: [CommonModule, DxDataGridModule],
  template: `
    <dx-data-grid></dx-data-grid>`,
  styles: [],
  encapsulation: ViewEncapsulation.None,
})
export class NxWelcomeComponent {
}
