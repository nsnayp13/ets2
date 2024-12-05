import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component, OnInit
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { UserResponse, UserExtResponse, CallProviderResponse } from '@ets/types';
import { BehaviorSubject, Observable } from 'rxjs';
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
// import DevExpress from 'devextreme';
// import applyChanges = DevExpress.data.applyChanges;
// import DevExpress from 'devextreme';
// import applyChanges = DevExpress.data.applyChanges;
// import { ComponentStore } from '@ngrx/component-store';
// import DevExpress from 'devextreme';
// import CustomStore = DevExpress.data.CustomStore;

import applyChanges from 'devextreme/data/apply_changes';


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
  // userExts$: Observable<UserExt[]>;
  // users$: Observable<User[]>;
  // callProviders$: Observable<CallProvider[]>;
  // dataSource: CustomStore;

  userExts$: Observable<any>;
  users$: Observable<any>;
  callProviders$: Observable<any>;

  changes: any = [];
  editRowKey?: null = null;
  isLoading = false;
  loadPanelPosition = { of: '#gridContainer' };

  constructor(
    private store: Store<{ userExts: UserExtResponse[] }>,
    private storeUser: Store<{ users: UserResponse[] }>,
    private storeCallProvider: Store<{ callProviders: CallProviderResponse[] }>,
    private cd: ChangeDetectorRef,
) {
    this.userExts$ = store.select((state) => state.userExts);
    this.users$ = storeUser.select((state) => state.users);
    this.callProviders$ = storeCallProvider.select((state) => state.callProviders);

    // this.dataSource = new CustomStore();
  }

  ngOnInit() {
    this.store.dispatch(loadUserExts());
    this.storeUser.dispatch(loadUsers());
    this.storeCallProvider.dispatch(loadCallProviders());

    this.userExts$.pipe().subscribe();
    this.users$.pipe().subscribe();
    this.callProviders$.pipe().subscribe();
  }

  customDisplayExpr(data: any): any {
    if (data) {
      return data.lastName + ' ' + data.name;
    }

    return '';
  }

  onSaving(e: DxDataGridTypes.SavingEvent) {
    const change = e.changes[0];

    console.log('Данные сохранены', e)

     if (change) {
      e.cancel = true;
      e.promise = this.processSaving(change);
     }
  }

  addUser(newUserExt: UserExtResponse) {
    // const newUserExt: UserExtResponse = { id: Math.random(), userId: 1, ext: '999', providerId: 1 };
    this.store.dispatch(addUserExt({ userExt: newUserExt }));
  }

  updateUser(userExt: UserExtResponse) {
    console.log('userExt', userExt);

    this.store.dispatch(updateUserExt({ userExt }));

    // this.store.selectSignal()

    setTimeout(() => {
      console.log('Обновить таблицу');
      // this.cd.markForCheck();
      this.cd.detectChanges();
    }, 3000)

    // this.dataGrid.instance.saveEditData();
  }

  deleteUser(id: number) {
    this.store.dispatch(deleteUserExt({ id }));
  }

  async processSaving(change: any) {
    this.isLoading = true;

    try {
      if(change.type == "insert") {
        console.log('insert', change.data, change.id);

        if(change.data) {
          this.addUser(change.data)
        }
      }
      if(change.type == "remove") {
        console.log('remove', change);
        this.deleteUser(change.key)
      }
      if(change.type == "update") {
        console.log('update', change);

        // const dataUpdate = change.data.map((userExt: any) => {
        //   userExt.id = userExt.key;
        // })
        // console.log('update', dataUpdate);

        if(change.data) {
          this.updateUser(change);

        applyChanges([{data: {id: 18,
            providerId: 1,
            ext: "2346",
            userId: 1,}
          }], [change.data]);

        // console.log('userExtList', userExtList);

          // applyChanges([12], [change]);
        }
        // this.cd.detectChanges();
        // this.cd.markForCheck();
      }

      this.editRowKey = null;
      this.changes = [];
    } finally {
      this.isLoading = false;
    }
  }

}
