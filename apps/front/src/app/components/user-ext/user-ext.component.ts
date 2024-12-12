import {
  ChangeDetectionStrategy,
  Component, OnInit
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  UserExtResponse,
  UserExtsState,
  UsersState,
  CallProvidersState, ChangeData, ICustomDisplayExpr
} from '@ets/types';
import { Observable } from 'rxjs';
import { Store } from '@ngrx/store';
import {
  DxButtonModule,
  DxCheckBoxModule,
  DxDataGridModule,
  DxLoadPanelModule,
  DxSelectBoxModule
} from 'devextreme-angular';
import { addUserExt, deleteUserExt, loadUserExts, updateUserExt } from './store/user-ext.actions';
import { loadUsers } from '../user/store/user.actions';
import { loadCallProviders } from '../call-provider/store/call-provider.action';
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
  // public userExtAll;

  private userExtUpdate: UserExtResponse | undefined;
  private userExtOld: UserExtResponse | undefined;

  private userExtLastId: number | undefined;
  private userExtAdd: UserExtResponse | undefined;

  private loading$: Observable<boolean> | undefined;
  userExtDataEntities$: Observable<any> | undefined;
  // userExtsDataService: EntityCollectionService<any>;

  public userExts$: Observable<UserExtsState>;
  public users$: Observable<UsersState>;
  public callProviders$: Observable<CallProvidersState>;

  public editRowKey?: null = null;
  public isLoading = false;
  public loadPanelPosition = { of: '#gridContainer' };

  constructor(
    private store: Store<{ userExts: UserExtsState }>,
    private storeUser: Store<{ users: UsersState }>,
    private storeCallProvider: Store<{ callProviders: CallProvidersState }>,
    private userExtDataService: UserExtDataService,

    private entityServices: EntityServices
  ) {
    this.userExts$ = store.select((state) => state.userExts);
    this.users$ = storeUser.select((state) => state.users);
    this.callProviders$ = storeCallProvider.select(
      (state) => state.callProviders
    );

    // Это как дубль с сервисом EntityCollectionServiceBase
    // Может так проще чтобы не создавать отдельно сервис для новых сущностей
    // this.userExtsDataService = entityServices.getEntityCollectionService('UserExt');
  }

  ngOnInit() {
    this.store.dispatch(loadUserExts());
    this.storeUser.dispatch(loadUsers());
    this.storeCallProvider.dispatch(loadCallProviders());

    this.userExts$.pipe().subscribe();
    this.users$.pipe().subscribe();
    this.callProviders$.pipe().subscribe();

    this.userExtDataService.getAll().subscribe((allUser) => {
      console.log('allUser', allUser);
    });

    this.userExtDataEntities$ = this.userExtDataService.entities$;
    this.loading$ = this.userExtDataService.loading$;

    this.userExtDataEntities$.subscribe((ve) => {
      console.log('entities$ ve', ve);
    });

    this.getAllUsersData();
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
    this.userExts$.subscribe((userExtData) => {
      this.userExtLastId =
        Math.max(...userExtData.userExts.map((ue) => ue.id!)) + 1;
    });

    this.userExtAdd = Object.assign({}, newUserExt, { id: this.userExtLastId });
    this.store.dispatch(addUserExt({ userExt: this.userExtAdd }));

    // this.userExtDataService.add(this.userExtAdd);
  }

  private updateUser(id: number, userExt: UserExtResponse) {
    this.userExts$.subscribe((userExtData) => {
      this.userExtOld = userExtData.userExts.find((ue) => ue.id === id);
    });

    this.userExtUpdate = Object.assign({}, this.userExtOld, userExt);
    this.store.dispatch(updateUserExt({ id, userExt: this.userExtUpdate }));

    // this.userExtDataService.update(userExt);
    // this.userExtDataService.updateOneInCache(userExt);
  }

  private deleteUser(id: number) {
    this.store.dispatch(deleteUserExt({ id }));
    // this.userExtDataService.delete(id);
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

  getAllUsersData() {
    this.userExtDataService.getAll();
  }

  addUserData(userExt: any) {
    this.userExtDataService.add(userExt);
  }

  updateUserData(userExt: any) {
    console.log('userExt.id', userExt);
    this.userExtDataService.update(userExt);
    this.userExtDataService.updateOneInCache(userExt);
  }

  deleteUserData(userExt: any) {
    this.userExtDataService.delete(userExt.id);
  }
}
