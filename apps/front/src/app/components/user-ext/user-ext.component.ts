import {
  ChangeDetectionStrategy,
  Component, OnInit
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  UserExtResponse, ChangeData, ICustomDisplayExpr
} from '@ets/types';
import { Observable } from 'rxjs';
import {
  DxButtonModule,
  DxCheckBoxModule,
  DxDataGridModule,
  DxLoadPanelModule,
  DxSelectBoxModule
} from 'devextreme-angular';
import { DxDataGridTypes } from 'devextreme-angular/ui/data-grid';
import { EntityCollectionService, EntityServices } from '@ngrx/data';
import { UserExtDataService } from './user-ext-data.service';


@Component({
  selector: 'app-user-ext',
  standalone: true,
  imports: [
    CommonModule,
    DxDataGridModule,
    DxButtonModule,
    DxSelectBoxModule,
    DxCheckBoxModule,
    DxLoadPanelModule,
  ],
  templateUrl: './user-ext.component.html',
  styleUrl: './user-ext.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserExtComponent implements OnInit {
  private userExtUpdate: UserExtResponse | undefined;
  private userExtOld: UserExtResponse | undefined;

  private userExtLastId: number | undefined;
  private userExtAdd: UserExtResponse | undefined;

  private loading$: Observable<boolean> | undefined;
  userExtDataEntities$!: Observable<any>;
  userDataEntities$!: Observable<any>;
  callProviderDataEntities$!: Observable<any>;

  userDataService: EntityCollectionService<any>;
  callProviderDataService: EntityCollectionService<any>;

  public editRowKey?: null = null;
  public isLoading = false;
  public loadPanelPosition = { of: '#gridContainer' };

  constructor(
    private userExtDataService: UserExtDataService,

    private entityServices: EntityServices
  ) {
    this.userDataService = entityServices.getEntityCollectionService('User');
    this.callProviderDataService =
      entityServices.getEntityCollectionService('CallProvider');
  }

  ngOnInit() {
    this.userExtDataEntities$ = this.userExtDataService.entities$;
    this.userDataEntities$ = this.userDataService.entities$;
    this.callProviderDataEntities$ = this.callProviderDataService.entities$;
    this.loading$ = this.userExtDataService.loading$;

    this.getUsersData();
    this.getUsersExtData();
    this.getCallProviderData();
  }

  public customDisplayExpr(data: ICustomDisplayExpr): string {
    if (data) {
      return data.lastName + ' ' + data.name;
    }

    return '';
  }

  public onSaving(e: DxDataGridTypes.SavingEvent) {
    const change: ChangeData = e.changes[0];
    if (change) {
      e.cancel = true;
      e.promise = this.processSaving(change);
    }
  }

  private addUser(newUserExt: UserExtResponse) {
    this.userExtDataEntities$.subscribe((userExtData) => {
      this.userExtLastId =
        Math.max(...userExtData.map((ue: any) => ue.id!)) + 1;
    });

    this.userExtAdd = Object.assign({}, newUserExt, { id: this.userExtLastId });

    this.userExtDataService.add(this.userExtAdd);
  }

  private updateUser(id: number, userExt: UserExtResponse) {
    this.userExtDataEntities$.subscribe((userExtData) => {
      this.userExtOld = userExtData.find((ue: any) => ue.id === id);
    });

    this.userExtUpdate = Object.assign({}, this.userExtOld, userExt);

    console.log('userExtUpdate', this.userExtUpdate);
    console.log('userExt', userExt);

    this.userExtDataService.update(this.userExtUpdate);
  }

  private deleteUser(id: number) {
    this.userExtDataService.delete(id);
  }

  private async processSaving(change: ChangeData) {
    this.isLoading = true;

    try {
      if (change.type == 'insert') {
        if (change.data) {
          this.addUser(change.data);
        }
      }
      if (change.type == 'remove') {
        this.deleteUser(change.key);
      }
      if (change.type == 'update') {
        if (change.data) {
          this.updateUser(change.key, change.data);
        }
      }

      this.editRowKey = null;
    } finally {
      this.isLoading = false;
    }
  }

  public onEditorPreparing(e: any) {
    if (e.parentType === 'dataRow' && e.dataField === 'id') {
      e.editorOptions.disabled = typeof e.row?.data.StateID !== 'number';
    }
  }

  getUsersData() {
    this.userDataService.getAll();
  }

  getUsersExtData() {
    this.userExtDataService.getAll();
  }

  getCallProviderData() {
    this.callProviderDataService.getAll();
  }
}
